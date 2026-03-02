import { Worker, type Job } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import type { Logger } from 'pino';
import { db, integrations, campaigns, adSets, ads } from '@attribridge/db';
import { clickhouse } from '@attribridge/clickhouse';
import { eq, and } from 'drizzle-orm';
import { formatDate, subDays } from '@attribridge/shared';
import { TikTokApiService } from '../services/tiktok-api.service';
import { QUEUE_NAMES } from '../queues/index';

/**
 * Job data for TikTok sync jobs.
 */
export interface TikTokSyncJobData {
  /** Optional specific integration ID to sync. If omitted, syncs all active TikTok integrations. */
  integrationId?: string;
  /** Whether to perform a full structure sync (campaigns, ad groups, ads). */
  fullSync?: boolean;
  /** Whether to sync creative assets. */
  syncCreatives?: boolean;
}

/**
 * Creates and returns a BullMQ Worker that processes TikTok Business sync jobs.
 *
 * The worker:
 * 1. Fetches all active TikTok integrations from PostgreSQL
 * 2. For each integration, checks/refreshes OAuth tokens
 * 3. Calls TikTok Business API to fetch campaigns, ad groups, ads, and metrics
 * 4. Transforms responses to the normalized ad_metrics_daily schema
 * 5. Batch inserts metrics into ClickHouse
 * 6. Upserts campaign structures in PostgreSQL
 * 7. Updates the integration's lastSyncAt timestamp
 */
export function createTikTokSyncWorker(
  connection: ConnectionOptions,
  logger: Logger
): Worker {
  const log = logger.child({ worker: 'tiktok-sync' });
  const tiktokApi = new TikTokApiService(logger);

  const worker = new Worker<TikTokSyncJobData>(
    QUEUE_NAMES.SYNC_TIKTOK,
    async (job: Job<TikTokSyncJobData>) => {
      const startTime = Date.now();
      log.info({ jobId: job.id, data: job.data }, 'Starting TikTok sync job');

      try {
        // Determine which integrations to sync
        const activeIntegrations = await getActiveTikTokIntegrations(
          job.data.integrationId
        );

        if (activeIntegrations.length === 0) {
          log.info('No active TikTok integrations found, skipping sync');
          return { synced: 0 };
        }

        log.info(
          { count: activeIntegrations.length },
          'Found active TikTok integrations to sync'
        );

        let totalSynced = 0;
        let totalErrors = 0;

        for (const integration of activeIntegrations) {
          try {
            await syncTikTokIntegration(integration, job.data, log, tiktokApi);
            totalSynced++;
          } catch (err) {
            totalErrors++;
            log.error(
              {
                integrationId: integration.id,
                tenantId: integration.tenantId,
                error: err,
              },
              'Failed to sync TikTok integration'
            );

            await db
              .update(integrations)
              .set({
                syncError: err instanceof Error ? err.message : 'Unknown error',
                updatedAt: new Date(),
              })
              .where(eq(integrations.id, integration.id));
          }
        }

        const durationMs = Date.now() - startTime;
        log.info(
          {
            jobId: job.id,
            synced: totalSynced,
            errors: totalErrors,
            durationMs,
          },
          'TikTok sync job completed'
        );

        return { synced: totalSynced, errors: totalErrors, durationMs };
      } catch (err) {
        log.error({ jobId: job.id, error: err }, 'TikTok sync job failed');
        throw err;
      }
    },
    {
      connection,
      concurrency: 3,
      limiter: {
        max: 10,
        duration: 60_000,
      },
    }
  );

  worker.on('failed', (job, err) => {
    log.error(
      { jobId: job?.id, error: err.message, attempts: job?.attemptsMade },
      'TikTok sync job failed'
    );
  });

  worker.on('completed', (job) => {
    log.debug({ jobId: job.id }, 'TikTok sync job completed successfully');
  });

  return worker;
}

/**
 * Fetch active TikTok integrations from PostgreSQL.
 */
async function getActiveTikTokIntegrations(specificId?: string) {
  if (specificId) {
    return db
      .select()
      .from(integrations)
      .where(
        and(
          eq(integrations.id, specificId),
          eq(integrations.platform, 'tiktok'),
          eq(integrations.status, 'active')
        )
      );
  }

  return db
    .select()
    .from(integrations)
    .where(
      and(
        eq(integrations.platform, 'tiktok'),
        eq(integrations.status, 'active')
      )
    );
}

/**
 * Sync a single TikTok integration: refresh token, fetch data, and store results.
 */
async function syncTikTokIntegration(
  integration: typeof integrations.$inferSelect,
  jobData: TikTokSyncJobData,
  log: Logger,
  tiktokApi: TikTokApiService
): Promise<void> {
  const { id: integrationId, tenantId, accountId, accessToken, refreshToken, tokenExpiresAt } = integration;

  log.info(
    { integrationId, tenantId, accountId },
    'Syncing TikTok integration'
  );

  // Step 1: Check and refresh OAuth token if needed
  let currentToken = accessToken;
  if (!currentToken) {
    throw new Error('No access token available for integration');
  }

  const isTokenExpired = tokenExpiresAt && tokenExpiresAt < new Date();
  if (isTokenExpired) {
    log.info({ integrationId }, 'Token expired, refreshing');
    currentToken = await tiktokApi.refreshToken({
      id: integrationId,
      tenantId,
      accountId,
      accessToken,
      refreshToken,
      tokenExpiresAt,
    });

    await db
      .update(integrations)
      .set({
        accessToken: currentToken,
        tokenExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // ~24 hours
        updatedAt: new Date(),
      })
      .where(eq(integrations.id, integrationId));
  }

  if (!accountId) {
    throw new Error('No advertiser ID configured for integration');
  }

  // Step 2: Fetch campaign structure (if full sync)
  if (jobData.fullSync) {
    await syncTikTokCampaignStructure(
      currentToken,
      accountId,
      integrationId,
      tenantId,
      log,
      tiktokApi
    );
  }

  // Step 3: Fetch insights for the last 2 days
  const now = new Date();
  const dateRange = {
    from: formatDate(subDays(now, 2)),
    to: formatDate(now),
  };

  const insights = await tiktokApi.getInsights(currentToken, accountId, dateRange);

  if (insights.length > 0) {
    // Step 4: Batch insert metrics into ClickHouse
    await clickhouse.insert({
      table: 'ad_metrics_daily',
      values: insights.map((row) => ({
        tenant_id: tenantId,
        date: row.date,
        platform: row.platform,
        account_id: row.account_id,
        campaign_id: row.campaign_id,
        ad_set_id: row.ad_set_id,
        ad_id: row.ad_id,
        creative_id: row.creative_id ?? '',
        impressions: row.impressions,
        clicks: row.clicks,
        spend: row.spend,
        reach: row.reach,
        frequency: row.frequency,
        cpm: row.cpm,
        cpc: row.cpc,
        ctr: row.ctr,
        platform_conversions: row.platform_conversions,
        platform_conversion_value: row.platform_conversion_value,
      })),
      format: 'JSONEachRow',
    });

    log.info(
      { integrationId, rowsInserted: insights.length },
      'Inserted TikTok insights into ClickHouse'
    );
  }

  // Step 5: Update integration lastSyncAt
  await db
    .update(integrations)
    .set({
      lastSyncAt: new Date(),
      syncError: null,
      updatedAt: new Date(),
    })
    .where(eq(integrations.id, integrationId));

  log.info(
    { integrationId, tenantId },
    'TikTok integration sync completed successfully'
  );
}

/**
 * Sync the full campaign/ad group/ad structure from TikTok into PostgreSQL.
 */
async function syncTikTokCampaignStructure(
  accessToken: string,
  advertiserId: string,
  integrationId: string,
  tenantId: string,
  log: Logger,
  tiktokApi: TikTokApiService
): Promise<void> {
  log.info({ integrationId }, 'Starting full TikTok campaign structure sync');

  const tiktokCampaigns = await tiktokApi.getCampaigns(accessToken, advertiserId);

  for (const camp of tiktokCampaigns) {
    // Upsert campaign in PostgreSQL
    await db
      .insert(campaigns)
      .values({
        tenantId,
        integrationId,
        platform: 'tiktok',
        externalId: camp.campaign_id,
        name: camp.campaign_name,
        status: camp.status.toLowerCase(),
        objective: camp.objective_type,
        dailyBudget: camp.budget_mode === 'BUDGET_MODE_DAY'
          ? String(camp.budget)
          : null,
        lifetimeBudget: camp.budget_mode === 'BUDGET_MODE_TOTAL'
          ? String(camp.budget)
          : null,
        startDate: camp.create_time ? new Date(camp.create_time) : null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [campaigns.tenantId, campaigns.platform, campaigns.externalId],
        set: {
          name: camp.campaign_name,
          status: camp.status.toLowerCase(),
          objective: camp.objective_type,
          updatedAt: new Date(),
        },
      });

    // Fetch ad groups for this campaign
    const tiktokAdGroups = await tiktokApi.getAdGroups(
      accessToken,
      advertiserId,
      camp.campaign_id
    );

    for (const adGroup of tiktokAdGroups) {
      const [parentCampaign] = await db
        .select({ id: campaigns.id })
        .from(campaigns)
        .where(
          and(
            eq(campaigns.tenantId, tenantId),
            eq(campaigns.platform, 'tiktok'),
            eq(campaigns.externalId, camp.campaign_id)
          )
        )
        .limit(1);

      if (!parentCampaign) continue;

      await db
        .insert(adSets)
        .values({
          tenantId,
          campaignId: parentCampaign.id,
          platform: 'tiktok',
          externalId: adGroup.adgroup_id,
          name: adGroup.adgroup_name,
          status: adGroup.status.toLowerCase(),
          targeting: adGroup.targeting,
          dailyBudget: adGroup.budget_mode === 'BUDGET_MODE_DAY'
            ? String(adGroup.budget)
            : null,
          updatedAt: new Date(),
        })
        .onConflictDoNothing();

      // Fetch ads for this ad group
      const tiktokAds = await tiktokApi.getAds(
        accessToken,
        advertiserId,
        adGroup.adgroup_id
      );

      for (const ad of tiktokAds) {
        const [parentAdGroup] = await db
          .select({ id: adSets.id })
          .from(adSets)
          .where(
            and(
              eq(adSets.tenantId, tenantId),
              eq(adSets.platform, 'tiktok'),
              eq(adSets.externalId, adGroup.adgroup_id)
            )
          )
          .limit(1);

        if (!parentAdGroup) continue;

        await db
          .insert(ads)
          .values({
            tenantId,
            adSetId: parentAdGroup.id,
            campaignId: parentCampaign.id,
            platform: 'tiktok',
            externalId: ad.ad_id,
            name: ad.ad_name,
            status: ad.status.toLowerCase(),
            updatedAt: new Date(),
          })
          .onConflictDoNothing();
      }
    }
  }

  log.info(
    { integrationId, campaigns: tiktokCampaigns.length },
    'TikTok campaign structure sync completed'
  );
}
