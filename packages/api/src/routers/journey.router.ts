import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { dateRangeSchema, formatDate } from '@attribridge/shared';
import {
  getTopConversionPaths,
  getJourneyStats,
} from '@attribridge/clickhouse';

export const journeyRouter = router({
  /**
   * Fetch the most common conversion paths (touchpoint sequences).
   */
  topPaths: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        conversionType: z.string().optional(),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const paths = await getTopConversionPaths(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
        conversionType: input.conversionType,
        limit: input.limit,
      });

      return paths;
    }),

  /**
   * Fetch aggregate journey statistics (avg touchpoints, time to conversion, etc.).
   */
  stats: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
      })
    )
    .query(async ({ ctx, input }) => {
      const stats = await getJourneyStats(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
      });

      return stats;
    }),
});
