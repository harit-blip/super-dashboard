import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { dateRangeSchema } from '@attribridge/shared';
import {
  getDashboardOverview,
  getMetricsTimeseries,
  getPlatformBreakdown,
} from '@attribridge/clickhouse';
import { formatDate } from '@attribridge/shared';

const platformsFilter = z
  .array(z.enum(['meta', 'google_ads', 'tiktok']))
  .optional();

export const dashboardRouter = router({
  /**
   * Fetch high-level KPI overview for the dashboard.
   */
  overview: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        platforms: platformsFilter,
      })
    )
    .query(async ({ ctx, input }) => {
      const kpis = await getDashboardOverview(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
        platforms: input.platforms,
      });

      return kpis;
    }),

  /**
   * Fetch time-series data for a specific metric.
   */
  metricsTimeseries: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        metric: z.enum([
          'spend',
          'revenue',
          'conversions',
          'impressions',
          'clicks',
          'roas',
          'cpa',
          'ctr',
          'cpc',
        ]),
        granularity: z.enum(['hourly', 'daily', 'weekly', 'monthly']),
        platforms: platformsFilter,
      })
    )
    .query(async ({ ctx, input }) => {
      const timeseries = await getMetricsTimeseries(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
        metric: input.metric,
        granularity: input.granularity,
        platforms: input.platforms,
      });

      return timeseries;
    }),

  /**
   * Fetch spend/revenue/conversions broken down by platform.
   */
  platformBreakdown: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
      })
    )
    .query(async ({ ctx, input }) => {
      const breakdown = await getPlatformBreakdown(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
      });

      return breakdown;
    }),

  /**
   * Fetch top-performing campaigns for the given date range.
   */
  topCampaigns: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        sortBy: z
          .enum(['spend', 'revenue', 'conversions', 'roas', 'cpa', 'ctr'])
          .default('spend'),
        limit: z.number().min(1).max(100).default(10),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const sortColMap: Record<string, string> = {
        spend: 'spend',
        revenue: 'revenue',
        conversions: 'conversions',
        roas: 'roas',
        cpa: 'cpa',
        ctr: 'ctr',
      };
      const sortCol = sortColMap[input.sortBy] ?? 'spend';

      const dateFrom = formatDate(input.dateRange.from);
      const dateTo = formatDate(input.dateRange.to);

      const [result, countResult] = await Promise.all([
        ctx.clickhouse.query({
          query: `
            SELECT
              campaign_id,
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
            GROUP BY campaign_id, platform
            ORDER BY ${sortCol} DESC
            LIMIT {limit:UInt32}
            OFFSET {offset:UInt32}
          `,
          query_params: {
            tenantId: ctx.tenantId,
            dateFrom,
            dateTo,
            limit: input.limit,
            offset: input.offset,
          },
          format: 'JSONEachRow',
        }),
        ctx.clickhouse.query({
          query: `
            SELECT count() AS total
            FROM (
              SELECT campaign_id, platform
              FROM ad_metrics_daily
              WHERE tenant_id = {tenantId:UUID}
                AND date >= {dateFrom:Date}
                AND date <= {dateTo:Date}
              GROUP BY campaign_id, platform
            )
          `,
          query_params: {
            tenantId: ctx.tenantId,
            dateFrom,
            dateTo,
          },
          format: 'JSONEachRow',
        }),
      ]);

      const rows = await result.json<
        Array<{
          campaign_id: string;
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

      const countRows = await countResult.json<Array<{ total: number }>>();
      const total = countRows[0]?.total ?? 0;

      // Enrich with campaign names from Postgres
      if (rows.length === 0) return { campaigns: [], total };

      const { campaigns } = await import('@attribridge/db');
      const { inArray, eq, and } = await import('drizzle-orm');

      const campaignIds = rows.map((r) => r.campaign_id).filter(Boolean);
      const campaignRecords =
        campaignIds.length > 0
          ? await ctx.db
              .select()
              .from(campaigns)
              .where(
                and(
                  eq(campaigns.tenantId, ctx.tenantId),
                  inArray(campaigns.id, campaignIds)
                )
              )
          : [];

      const campaignMap = new Map(
        campaignRecords.map((c) => [c.id, c])
      );

      const enriched = rows.map((row) => ({
        ...row,
        campaignName: campaignMap.get(row.campaign_id)?.name ?? null,
        status: campaignMap.get(row.campaign_id)?.status ?? null,
      }));

      return { campaigns: enriched, total };
    }),
});
