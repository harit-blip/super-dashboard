import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { dateRangeSchema, formatDate } from '@attribridge/shared';

export const insightsRouter = router({
  /**
   * Detect anomalies in ad performance metrics.
   * Uses statistical analysis to identify significant deviations from expected values.
   */
  anomalies: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Query recent metrics and compare against historical baselines
      const result = await ctx.clickhouse.query({
        query: `
          WITH daily_metrics AS (
            SELECT
              date,
              platform,
              sum(spend) AS spend,
              sum(impressions) AS impressions,
              sum(clicks) AS clicks,
              sum(platform_conversions) AS conversions,
              if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas,
              if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS ctr
            FROM ad_metrics_daily
            WHERE tenant_id = {tenantId:UUID}
              AND date >= {dateFrom:Date}
              AND date <= {dateTo:Date}
            GROUP BY date, platform
          ),
          baseline AS (
            SELECT
              platform,
              avg(spend) AS avg_spend,
              stddevPop(spend) AS std_spend,
              avg(roas) AS avg_roas,
              stddevPop(roas) AS std_roas,
              avg(ctr) AS avg_ctr,
              stddevPop(ctr) AS std_ctr
            FROM daily_metrics
            GROUP BY platform
          )
          SELECT
            dm.date,
            dm.platform,
            dm.spend,
            dm.roas,
            dm.ctr,
            b.avg_spend,
            b.std_spend,
            b.avg_roas,
            b.std_roas,
            abs(dm.spend - b.avg_spend) / if(b.std_spend > 0, b.std_spend, 1) AS spend_zscore,
            abs(dm.roas - b.avg_roas) / if(b.std_roas > 0, b.std_roas, 1) AS roas_zscore,
            abs(dm.ctr - b.avg_ctr) / if(b.std_ctr > 0, b.std_ctr, 1) AS ctr_zscore
          FROM daily_metrics dm
          JOIN baseline b ON dm.platform = b.platform
          WHERE spend_zscore > 2 OR roas_zscore > 2 OR ctr_zscore > 2
          ORDER BY dm.date DESC
        `,
        query_params: {
          tenantId: ctx.tenantId,
          dateFrom: formatDate(input.dateRange.from),
          dateTo: formatDate(input.dateRange.to),
        },
        format: 'JSONEachRow',
      });

      const rawAnomalies = await result.json<
        Array<{
          date: string;
          platform: string;
          spend: number;
          roas: number;
          ctr: number;
          avg_spend: number;
          std_spend: number;
          avg_roas: number;
          std_roas: number;
          spend_zscore: number;
          roas_zscore: number;
          ctr_zscore: number;
        }>
      >();

      // Classify severity based on z-score magnitude
      const anomalies = rawAnomalies.map((a) => {
        const maxZscore = Math.max(a.spend_zscore, a.roas_zscore, a.ctr_zscore);
        let severity: 'low' | 'medium' | 'high' | 'critical';
        if (maxZscore >= 4) severity = 'critical';
        else if (maxZscore >= 3) severity = 'high';
        else if (maxZscore >= 2.5) severity = 'medium';
        else severity = 'low';

        // Determine what metric is anomalous
        const affectedMetrics: string[] = [];
        if (a.spend_zscore > 2) affectedMetrics.push('spend');
        if (a.roas_zscore > 2) affectedMetrics.push('roas');
        if (a.ctr_zscore > 2) affectedMetrics.push('ctr');

        return {
          date: a.date,
          platform: a.platform,
          severity,
          affectedMetrics,
          details: {
            spend: { value: a.spend, expected: a.avg_spend, zscore: a.spend_zscore },
            roas: { value: a.roas, expected: a.avg_roas, zscore: a.roas_zscore },
            ctr: { value: a.ctr, expected: 0, zscore: a.ctr_zscore },
          },
        };
      });

      // Filter by severity if specified
      const filtered = input.severity
        ? anomalies.filter((a) => a.severity === input.severity)
        : anomalies;

      return filtered;
    }),

  /**
   * Generate a simple forecast for a given metric.
   * Uses linear regression over recent data to project future values.
   */
  forecast: tenantProcedure
    .input(
      z.object({
        metric: z.enum([
          'spend',
          'revenue',
          'conversions',
          'roas',
          'cpa',
        ]),
        horizonDays: z.number().min(1).max(90).default(14),
      })
    )
    .query(async ({ ctx, input }) => {
      // Fetch the last 60 days of data for trend analysis
      const metricCol =
        {
          spend: 'sum(spend)',
          revenue: 'sum(platform_conversion_value)',
          conversions: 'sum(platform_conversions)',
          roas: 'if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0)',
          cpa: 'if(sum(platform_conversions) > 0, sum(spend) / sum(platform_conversions), 0)',
        }[input.metric] ?? 'sum(spend)';

      const result = await ctx.clickhouse.query({
        query: `
          SELECT
            toString(date) AS date,
            ${metricCol} AS value
          FROM ad_metrics_daily
          WHERE tenant_id = {tenantId:UUID}
            AND date >= today() - 60
            AND date <= today()
          GROUP BY date
          ORDER BY date
        `,
        query_params: {
          tenantId: ctx.tenantId,
        },
        format: 'JSONEachRow',
      });

      const historicalData = await result.json<
        Array<{ date: string; value: number }>
      >();

      // Simple linear regression for forecasting
      // TODO: Replace with a more sophisticated forecasting model (e.g., Prophet, ARIMA)
      if (historicalData.length < 7) {
        return {
          metric: input.metric,
          historical: historicalData,
          forecast: [],
          trend: 'insufficient_data' as const,
          confidence: 0,
        };
      }

      const n = historicalData.length;
      const xValues = historicalData.map((_, i) => i);
      const yValues = historicalData.map((d) => d.value);

      const sumX = xValues.reduce((a, b) => a + b, 0);
      const sumY = yValues.reduce((a, b) => a + b, 0);
      const sumXY = xValues.reduce((acc, x, i) => acc + x * yValues[i], 0);
      const sumX2 = xValues.reduce((acc, x) => acc + x * x, 0);

      const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
      const intercept = (sumY - slope * sumX) / n;

      // Generate forecast points
      const lastDate = new Date(historicalData[n - 1].date);
      const forecast = Array.from({ length: input.horizonDays }, (_, i) => {
        const forecastDate = new Date(lastDate);
        forecastDate.setDate(forecastDate.getDate() + i + 1);
        const forecastedValue = Math.max(0, intercept + slope * (n + i));
        return {
          date: forecastDate.toISOString().split('T')[0],
          value: Number(forecastedValue.toFixed(2)),
        };
      });

      const trend =
        slope > 0.01 ? ('increasing' as const) : slope < -0.01 ? ('decreasing' as const) : ('stable' as const);

      // Simple R-squared for confidence
      const yMean = sumY / n;
      const ssRes = yValues.reduce(
        (acc, y, i) => acc + Math.pow(y - (intercept + slope * i), 2),
        0
      );
      const ssTot = yValues.reduce((acc, y) => acc + Math.pow(y - yMean, 2), 0);
      const rSquared = ssTot > 0 ? 1 - ssRes / ssTot : 0;

      return {
        metric: input.metric,
        historical: historicalData,
        forecast,
        trend,
        confidence: Number(Math.max(0, rSquared).toFixed(3)),
      };
    }),

  /**
   * Generate actionable recommendations based on current performance data.
   */
  recommendations: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
      })
    )
    .query(async ({ ctx, input }) => {
      // Fetch platform-level performance to generate recommendations
      const result = await ctx.clickhouse.query({
        query: `
          SELECT
            platform,
            sum(spend) AS spend,
            sum(platform_conversion_value) AS revenue,
            sum(platform_conversions) AS conversions,
            if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas,
            if(sum(platform_conversions) > 0, sum(spend) / sum(platform_conversions), 0) AS cpa,
            if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS ctr,
            sum(impressions) AS impressions,
            sum(clicks) AS clicks
          FROM ad_metrics_daily
          WHERE tenant_id = {tenantId:UUID}
            AND date >= {dateFrom:Date}
            AND date <= {dateTo:Date}
          GROUP BY platform
          ORDER BY spend DESC
        `,
        query_params: {
          tenantId: ctx.tenantId,
          dateFrom: formatDate(input.dateRange.from),
          dateTo: formatDate(input.dateRange.to),
        },
        format: 'JSONEachRow',
      });

      const platformData = await result.json<
        Array<{
          platform: string;
          spend: number;
          revenue: number;
          conversions: number;
          roas: number;
          cpa: number;
          ctr: number;
          impressions: number;
          clicks: number;
        }>
      >();

      // TODO: Integrate with AI service for more sophisticated recommendations
      // For now, generate rule-based recommendations
      const recommendations: Array<{
        id: string;
        type: 'budget' | 'creative' | 'targeting' | 'bidding';
        priority: 'low' | 'medium' | 'high';
        title: string;
        description: string;
        platform: string | null;
        estimatedImpact: string;
      }> = [];

      let recIndex = 0;

      for (const platform of platformData) {
        // Low ROAS recommendation
        if (platform.roas < 1 && platform.spend > 0) {
          recommendations.push({
            id: `rec-${recIndex++}`,
            type: 'budget',
            priority: 'high',
            title: `Underperforming ROAS on ${platform.platform}`,
            description: `${platform.platform} is returning ${platform.roas.toFixed(2)}x ROAS. Consider reducing spend or optimizing targeting to improve return.`,
            platform: platform.platform,
            estimatedImpact: `Save up to ${((1 - platform.roas) * platform.spend * 0.3).toFixed(0)} in wasted spend`,
          });
        }

        // High ROAS - scale up recommendation
        if (platform.roas > 3 && platform.spend > 0) {
          recommendations.push({
            id: `rec-${recIndex++}`,
            type: 'budget',
            priority: 'medium',
            title: `Scale opportunity on ${platform.platform}`,
            description: `${platform.platform} is delivering ${platform.roas.toFixed(2)}x ROAS. Consider increasing budget allocation to capture more conversions.`,
            platform: platform.platform,
            estimatedImpact: `Potential ${(platform.roas * 0.2 * platform.spend).toFixed(0)} additional revenue`,
          });
        }

        // Low CTR recommendation
        if (platform.ctr < 1 && platform.impressions > 1000) {
          recommendations.push({
            id: `rec-${recIndex++}`,
            type: 'creative',
            priority: 'medium',
            title: `Low CTR on ${platform.platform}`,
            description: `CTR is ${platform.ctr.toFixed(2)}% on ${platform.platform}. Consider testing new ad creatives or refining audience targeting.`,
            platform: platform.platform,
            estimatedImpact: 'Improving CTR by 0.5% could reduce CPC significantly',
          });
        }
      }

      // Cross-platform budget rebalance recommendation
      if (platformData.length >= 2) {
        const sorted = [...platformData].sort((a, b) => b.roas - a.roas);
        const best = sorted[0];
        const worst = sorted[sorted.length - 1];

        if (best && worst && best.roas > worst.roas * 2) {
          recommendations.push({
            id: `rec-${recIndex++}`,
            type: 'budget',
            priority: 'high',
            title: 'Rebalance budget across platforms',
            description: `${best.platform} (${best.roas.toFixed(2)}x ROAS) significantly outperforms ${worst.platform} (${worst.roas.toFixed(2)}x ROAS). Consider shifting budget from ${worst.platform} to ${best.platform}.`,
            platform: null,
            estimatedImpact: `Potential improvement of overall ROAS by reallocating spend`,
          });
        }
      }

      return recommendations;
    }),

  /**
   * Generate an executive summary of performance over the given period.
   */
  summary: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
      })
    )
    .query(async ({ ctx, input }) => {
      // Fetch current period metrics
      const currentResult = await ctx.clickhouse.query({
        query: `
          SELECT
            sum(spend) AS total_spend,
            sum(platform_conversion_value) AS total_revenue,
            sum(platform_conversions) AS total_conversions,
            if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas,
            if(sum(platform_conversions) > 0, sum(spend) / sum(platform_conversions), 0) AS cpa,
            sum(impressions) AS total_impressions,
            sum(clicks) AS total_clicks,
            if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS ctr
          FROM ad_metrics_daily
          WHERE tenant_id = {tenantId:UUID}
            AND date >= {dateFrom:Date}
            AND date <= {dateTo:Date}
        `,
        query_params: {
          tenantId: ctx.tenantId,
          dateFrom: formatDate(input.dateRange.from),
          dateTo: formatDate(input.dateRange.to),
        },
        format: 'JSONEachRow',
      });

      const current = (
        await currentResult.json<
          Array<{
            total_spend: number;
            total_revenue: number;
            total_conversions: number;
            roas: number;
            cpa: number;
            total_impressions: number;
            total_clicks: number;
            ctr: number;
          }>
        >()
      )[0];

      // Calculate the same-length previous period for comparison
      const daysDiff =
        Math.ceil(
          (input.dateRange.to.getTime() - input.dateRange.from.getTime()) /
            (1000 * 60 * 60 * 24)
        ) + 1;

      const prevFrom = new Date(input.dateRange.from);
      prevFrom.setDate(prevFrom.getDate() - daysDiff);
      const prevTo = new Date(input.dateRange.from);
      prevTo.setDate(prevTo.getDate() - 1);

      const prevResult = await ctx.clickhouse.query({
        query: `
          SELECT
            sum(spend) AS total_spend,
            sum(platform_conversion_value) AS total_revenue,
            sum(platform_conversions) AS total_conversions,
            if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas,
            if(sum(platform_conversions) > 0, sum(spend) / sum(platform_conversions), 0) AS cpa,
            sum(impressions) AS total_impressions,
            sum(clicks) AS total_clicks,
            if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS ctr
          FROM ad_metrics_daily
          WHERE tenant_id = {tenantId:UUID}
            AND date >= {prevFrom:Date}
            AND date <= {prevTo:Date}
        `,
        query_params: {
          tenantId: ctx.tenantId,
          prevFrom: formatDate(prevFrom),
          prevTo: formatDate(prevTo),
        },
        format: 'JSONEachRow',
      });

      const previous = (
        await prevResult.json<
          Array<{
            total_spend: number;
            total_revenue: number;
            total_conversions: number;
            roas: number;
            cpa: number;
            total_impressions: number;
            total_clicks: number;
            ctr: number;
          }>
        >()
      )[0];

      // Calculate period-over-period changes
      function pctChange(curr: number, prev: number): number {
        if (prev === 0) return curr > 0 ? 100 : 0;
        return Number((((curr - prev) / prev) * 100).toFixed(2));
      }

      const defaults = {
        total_spend: 0,
        total_revenue: 0,
        total_conversions: 0,
        roas: 0,
        cpa: 0,
        total_impressions: 0,
        total_clicks: 0,
        ctr: 0,
      };

      const c = current ?? defaults;
      const p = previous ?? defaults;

      return {
        current: c,
        previous: p,
        changes: {
          spend: pctChange(c.total_spend, p.total_spend),
          revenue: pctChange(c.total_revenue, p.total_revenue),
          conversions: pctChange(c.total_conversions, p.total_conversions),
          roas: pctChange(c.roas, p.roas),
          cpa: pctChange(c.cpa, p.cpa),
          impressions: pctChange(c.total_impressions, p.total_impressions),
          clicks: pctChange(c.total_clicks, p.total_clicks),
          ctr: pctChange(c.ctr, p.ctr),
        },
        periodDays: daysDiff,
      };
    }),
});
