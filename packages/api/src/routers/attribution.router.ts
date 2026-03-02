import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import {
  dateRangeSchema,
  attributionConfigSchema,
  ATTRIBUTION_MODELS,
  formatDate,
} from '@attribridge/shared';
import {
  getAttributionResults,
  getModelComparison,
} from '@attribridge/clickhouse';
import { attributionConfigs } from '@attribridge/db';
import { eq } from 'drizzle-orm';

const groupBySchema = z.enum([
  'platform',
  'campaign',
  'ad_set',
  'ad',
  'creative',
  'source',
]);

export const attributionRouter = router({
  /**
   * Fetch attribution results for a given model, grouped by a dimension.
   */
  results: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        model: z.enum(ATTRIBUTION_MODELS),
        groupBy: groupBySchema,
        conversionType: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const results = await getAttributionResults(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
        model: input.model,
        groupBy: input.groupBy,
        conversionType: input.conversionType,
      });

      return results;
    }),

  /**
   * Compare multiple attribution models side by side.
   */
  compareModels: tenantProcedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        models: z.array(z.enum(ATTRIBUTION_MODELS)).min(2).max(6),
        groupBy: z.enum(['platform', 'campaign', 'source']),
      })
    )
    .query(async ({ ctx, input }) => {
      const comparison = await getModelComparison(ctx.clickhouse, {
        tenantId: ctx.tenantId,
        dateFrom: formatDate(input.dateRange.from),
        dateTo: formatDate(input.dateRange.to),
        models: input.models,
        groupBy: input.groupBy,
      });

      return comparison;
    }),

  /**
   * Get the current attribution configuration for the tenant.
   */
  getConfig: tenantProcedure.query(async ({ ctx }) => {
    const config = await ctx.db.query.attributionConfigs.findFirst({
      where: eq(attributionConfigs.tenantId, ctx.tenantId),
    });

    if (!config) {
      // Return default config if none exists
      return {
        id: null,
        tenantId: ctx.tenantId,
        defaultModel: 'last_touch' as const,
        lookbackWindowDays: 30,
        conversionEvents: ['purchase', 'signup', 'lead'],
        excludedChannels: [] as string[],
        positionBasedWeights: { first: 0.4, middle: 0.2, last: 0.4 },
        timeDecayHalfLifeHours: 168,
      };
    }

    return config;
  }),

  /**
   * Update the attribution configuration for the tenant.
   */
  updateConfig: tenantProcedure
    .input(attributionConfigSchema)
    .mutation(async ({ ctx, input }) => {
      // Check if a config already exists
      const existing = await ctx.db.query.attributionConfigs.findFirst({
        where: eq(attributionConfigs.tenantId, ctx.tenantId),
      });

      if (existing) {
        const [updated] = await ctx.db
          .update(attributionConfigs)
          .set({
            defaultModel: input.defaultModel,
            lookbackWindowDays: input.lookbackWindowDays,
            conversionEvents: input.conversionEvents,
            excludedChannels: input.excludedChannels,
            positionBasedWeights: input.positionBasedWeights,
            timeDecayHalfLifeHours: input.timeDecayHalfLifeHours,
            updatedAt: new Date(),
          })
          .where(eq(attributionConfigs.id, existing.id))
          .returning();

        return updated;
      }

      // Create new config
      const [created] = await ctx.db
        .insert(attributionConfigs)
        .values({
          tenantId: ctx.tenantId,
          defaultModel: input.defaultModel,
          lookbackWindowDays: input.lookbackWindowDays,
          conversionEvents: input.conversionEvents,
          excludedChannels: input.excludedChannels,
          positionBasedWeights: input.positionBasedWeights,
          timeDecayHalfLifeHours: input.timeDecayHalfLifeHours,
        })
        .returning();

      return created;
    }),

  /**
   * Enqueue a BullMQ job to recompute attribution for the tenant.
   */
  recompute: tenantProcedure
    .input(
      z
        .object({
          models: z.array(z.enum(ATTRIBUTION_MODELS)).optional(),
          dateRange: dateRangeSchema.optional(),
        })
        .optional()
    )
    .mutation(async ({ ctx, input }) => {
      // Enqueue a BullMQ job via Redis
      // The worker process picks up this job and runs the attribution engine.
      const jobPayload = {
        tenantId: ctx.tenantId,
        models: input?.models ?? null,
        dateRange: input?.dateRange
          ? {
              from: formatDate(input.dateRange.from),
              to: formatDate(input.dateRange.to),
            }
          : null,
        requestedBy: ctx.userId,
        requestedAt: new Date().toISOString(),
      };

      // Push to the BullMQ attribution queue via Redis
      // BullMQ stores jobs as Redis keys with a specific format.
      // We use XADD to the stream that BullMQ listens on.
      const jobId = `attr-${ctx.tenantId}-${Date.now()}`;
      await ctx.redis.xadd(
        'bull:attribution:events',
        '*',
        'event',
        'add',
        'jobId',
        jobId,
        'data',
        JSON.stringify(jobPayload)
      );

      // Also store job metadata for status tracking
      await ctx.redis.set(
        `attribution:job:${jobId}`,
        JSON.stringify({
          ...jobPayload,
          status: 'queued',
          jobId,
        }),
        'EX',
        3600 // TTL: 1 hour
      );

      return { jobId, status: 'queued' as const };
    }),
});
