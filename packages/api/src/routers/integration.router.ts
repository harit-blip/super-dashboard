import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { connectIntegrationSchema } from '@attribridge/shared';
import { integrations } from '@attribridge/db';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export const integrationRouter = router({
  /**
   * List all integrations (platform connections) for the current tenant.
   */
  list: tenantProcedure.query(async ({ ctx }) => {
    const results = await ctx.db
      .select({
        id: integrations.id,
        tenantId: integrations.tenantId,
        platform: integrations.platform,
        accountId: integrations.accountId,
        accountName: integrations.accountName,
        status: integrations.status,
        lastSyncAt: integrations.lastSyncAt,
        syncError: integrations.syncError,
        metadata: integrations.metadata,
        createdAt: integrations.createdAt,
        updatedAt: integrations.updatedAt,
      })
      .from(integrations)
      .where(eq(integrations.tenantId, ctx.tenantId))
      .orderBy(integrations.platform);

    return results;
  }),

  /**
   * Connect a new ad platform integration via OAuth auth code exchange.
   */
  connect: tenantProcedure
    .input(connectIntegrationSchema)
    .mutation(async ({ ctx, input }) => {
      // Check if an integration for this platform already exists
      const existing = await ctx.db.query.integrations.findFirst({
        where: and(
          eq(integrations.tenantId, ctx.tenantId),
          eq(integrations.platform, input.platform)
        ),
      });

      if (existing && existing.status === 'active') {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `An active ${input.platform} integration already exists. Disconnect it first.`,
        });
      }

      // TODO: Exchange authCode for access/refresh tokens via the platform's OAuth API.
      // This would call the respective platform SDK:
      //   - Meta: Facebook Business SDK
      //   - Google Ads: Google OAuth2 -> Google Ads API
      //   - TikTok: TikTok Marketing API
      //
      // For now, we store the auth code and mark as active.
      // In production, the token exchange happens here.

      if (existing) {
        // Re-activate a disconnected integration
        const [updated] = await ctx.db
          .update(integrations)
          .set({
            status: 'active',
            accessToken: input.authCode, // TODO: Replace with actual token from OAuth exchange
            syncError: null,
            updatedAt: new Date(),
          })
          .where(eq(integrations.id, existing.id))
          .returning();

        return { integration: updated, reconnected: true };
      }

      const [integration] = await ctx.db
        .insert(integrations)
        .values({
          tenantId: ctx.tenantId,
          platform: input.platform,
          accessToken: input.authCode, // TODO: Replace with actual token from OAuth exchange
          status: 'active',
        })
        .returning();

      return { integration, reconnected: false };
    }),

  /**
   * Disconnect an ad platform integration.
   */
  disconnect: tenantProcedure
    .input(
      z.object({
        integrationId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const integration = await ctx.db.query.integrations.findFirst({
        where: and(
          eq(integrations.id, input.integrationId),
          eq(integrations.tenantId, ctx.tenantId)
        ),
      });

      if (!integration) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Integration not found.',
        });
      }

      const [updated] = await ctx.db
        .update(integrations)
        .set({
          status: 'disconnected',
          accessToken: null,
          refreshToken: null,
          updatedAt: new Date(),
        })
        .where(eq(integrations.id, input.integrationId))
        .returning();

      return updated;
    }),

  /**
   * Get the sync status of all integrations (or a specific one).
   */
  syncStatus: tenantProcedure
    .input(
      z
        .object({
          integrationId: z.string().uuid().optional(),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const query = ctx.db
        .select({
          id: integrations.id,
          platform: integrations.platform,
          status: integrations.status,
          lastSyncAt: integrations.lastSyncAt,
          syncError: integrations.syncError,
        })
        .from(integrations)
        .where(eq(integrations.tenantId, ctx.tenantId));

      // TODO: Filter by integrationId if provided. Drizzle dynamic where
      // requires building the condition outside. For now we fetch all and filter.
      const results = await query;

      if (input?.integrationId) {
        const filtered = results.filter((r) => r.id === input.integrationId);
        if (filtered.length === 0) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Integration not found.',
          });
        }
        return filtered;
      }

      return results;
    }),

  /**
   * Trigger a manual data sync for an integration.
   * Enqueues a BullMQ job for the sync worker.
   */
  triggerSync: tenantProcedure
    .input(
      z.object({
        integrationId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const integration = await ctx.db.query.integrations.findFirst({
        where: and(
          eq(integrations.id, input.integrationId),
          eq(integrations.tenantId, ctx.tenantId)
        ),
      });

      if (!integration) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Integration not found.',
        });
      }

      if (integration.status !== 'active') {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Cannot sync a ${integration.status} integration. Please reconnect first.`,
        });
      }

      // Enqueue sync job via Redis / BullMQ
      const jobId = `sync-${integration.platform}-${ctx.tenantId}-${Date.now()}`;
      const jobPayload = {
        integrationId: integration.id,
        tenantId: ctx.tenantId,
        platform: integration.platform,
        requestedBy: ctx.userId,
        requestedAt: new Date().toISOString(),
      };

      await ctx.redis.xadd(
        'bull:sync:events',
        '*',
        'event',
        'add',
        'jobId',
        jobId,
        'data',
        JSON.stringify(jobPayload)
      );

      await ctx.redis.set(
        `sync:job:${jobId}`,
        JSON.stringify({
          ...jobPayload,
          status: 'queued',
          jobId,
        }),
        'EX',
        3600
      );

      return { jobId, status: 'queued' as const };
    }),
});
