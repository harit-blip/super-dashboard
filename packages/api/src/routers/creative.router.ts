import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { dateRangeSchema, formatDate } from '@attribridge/shared';
import { getCreativeRankings } from '@attribridge/clickhouse';
import { creatives } from '@attribridge/db';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export const creativeRouter = router({
  /**
   * Get ranked list of creatives by performance metrics.
   */
  rankings: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        sortBy: z
          .enum(['spend', 'roas', 'ctr', 'conversions', 'cpa'])
          .default('spend'),
        type: z
          .enum(['image', 'video', 'carousel', 'text'])
          .optional(),
        platform: z.enum(['meta', 'google_ads', 'tiktok']).optional(),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      // Get performance metrics from ClickHouse
      const rankings = await getCreativeRankings(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
        sortBy: input.sortBy,
        platform: input.platform,
        limit: input.limit,
      });

      if (rankings.length === 0) return [];

      // Enrich with creative metadata from Postgres
      const creativeIds = rankings.map((r) => r.creativeId).filter(Boolean);

      const { inArray } = await import('drizzle-orm');
      const creativeRecords =
        creativeIds.length > 0
          ? await ctx.db
              .select()
              .from(creatives)
              .where(
                and(
                  eq(creatives.tenantId, ctx.tenantId),
                  inArray(creatives.id, creativeIds)
                )
              )
          : [];

      const creativeMap = new Map(
        creativeRecords.map((c) => [c.id, c])
      );

      // Filter by type if specified (done post-enrichment since type is in Postgres)
      const enriched = rankings
        .map((row) => {
          const meta = creativeMap.get(row.creativeId);
          return {
            ...row,
            type: meta?.type ?? null,
            title: meta?.title ?? null,
            body: meta?.body ?? null,
            thumbnailUrl: meta?.thumbnailUrl ?? null,
            mediaUrl: meta?.mediaUrl ?? null,
            ctaType: meta?.ctaType ?? null,
          };
        })
        .filter((row) => {
          if (!input.type) return true;
          return row.type === input.type;
        });

      return enriched;
    }),

  /**
   * Get detailed performance data for a single creative.
   */
  detail: tenantProcedure
    .input(
      z.object({
        creativeId: z.string().uuid(),
        dateRange: dateRangeSchema,
      })
    )
    .query(async ({ ctx, input }) => {
      // Fetch creative metadata from Postgres
      const creative = await ctx.db.query.creatives.findFirst({
        where: and(
          eq(creatives.id, input.creativeId),
          eq(creatives.tenantId, ctx.tenantId)
        ),
      });

      if (!creative) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Creative not found.',
        });
      }

      // Fetch performance metrics from ClickHouse
      const result = await ctx.clickhouse.query({
        query: `
          SELECT
            sum(impressions) AS impressions,
            sum(clicks) AS clicks,
            sum(spend) AS spend,
            if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS ctr,
            if(sum(clicks) > 0, sum(spend) / sum(clicks), 0) AS cpc,
            sum(platform_conversions) AS conversions,
            sum(platform_conversion_value) AS revenue,
            if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0) AS roas
          FROM ad_metrics_daily
          WHERE tenant_id = {tenantId:UUID}
            AND creative_id = {creativeId:UUID}
            AND date >= {dateFrom:Date}
            AND date <= {dateTo:Date}
        `,
        query_params: {
          tenantId: ctx.tenantId,
          creativeId: input.creativeId,
          dateFrom: formatDate(input.dateRange.from),
          dateTo: formatDate(input.dateRange.to),
        },
        format: 'JSONEachRow',
      });

      const metrics = await result.json<
        Array<{
          impressions: number;
          clicks: number;
          spend: number;
          ctr: number;
          cpc: number;
          conversions: number;
          revenue: number;
          roas: number;
        }>
      >();

      // Fetch daily timeseries for the creative
      const timeseriesResult = await ctx.clickhouse.query({
        query: `
          SELECT
            toString(date) AS date,
            sum(spend) AS spend,
            sum(impressions) AS impressions,
            sum(clicks) AS clicks,
            sum(platform_conversions) AS conversions,
            sum(platform_conversion_value) AS revenue
          FROM ad_metrics_daily
          WHERE tenant_id = {tenantId:UUID}
            AND creative_id = {creativeId:UUID}
            AND date >= {dateFrom:Date}
            AND date <= {dateTo:Date}
          GROUP BY date
          ORDER BY date
        `,
        query_params: {
          tenantId: ctx.tenantId,
          creativeId: input.creativeId,
          dateFrom: formatDate(input.dateRange.from),
          dateTo: formatDate(input.dateRange.to),
        },
        format: 'JSONEachRow',
      });

      const timeseries = await timeseriesResult.json<
        Array<{
          date: string;
          spend: number;
          impressions: number;
          clicks: number;
          conversions: number;
          revenue: number;
        }>
      >();

      return {
        creative,
        metrics: metrics[0] ?? {
          impressions: 0,
          clicks: 0,
          spend: 0,
          ctr: 0,
          cpc: 0,
          conversions: 0,
          revenue: 0,
          roas: 0,
        },
        timeseries,
      };
    }),
});
