import { Worker, type Job } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import type { Logger } from 'pino';
import { db, integrations, campaigns, adSets, ads } from '@attribridge/db';
import { clickhouse } from '@attribridge/clickhouse';
import { eq, and } from 'drizzle-orm';
import { formatDate, subDays } from '@attribridge/shared';
import { MetaApiService } from '../services/meta-api.service';
import { QUEUE_NAMES } from '../queues/index';

/**
 * Job data for Meta sync jobs.
 */
export interface MetaSyncJobData {
  /** Optional specific integration ID to sync. If omitted, syncs all active Meta integrations. */
  integrationId?: string;
  /** Whether to perform a full structure sync (campaigns, ad sets, ads). */
  fullSync?: boolean;
  /** Whether to sync creative assets. */
  syncCreatives?: boolean;
}

/**
 * Creates and returns a BullMQ Worker that processes Meta platform sync jobs.
 *
 * The worker:
 * 1. Fetches all active Meta integrations from PostgreSQL
 * 2. For each integration, checks/refreshes OAuth tokens
 * 3. Calls Meta Marketing API to fetch campaigns, ad sets, ads, and insights
 * 4. Transforms responses to the normalized ad_metrics_daily schema
 * 5. Batch inserts metrics into ClickHouse
 * 6. Upserts campaign structures in PostgreSQL
 * 7. Updates the integration's lastSyncAt timestamp
 */
export function createMetaSyncWorker(
  connection: ConnectionOptions,
  logger: Logger
): Worker {
  const log = logger.child({ worker: 'meta-sync' });
  const metaApi = new MetaApiService(logger);

  const worker = new Worker<MetaSyncJobData>(
    QUEUE_NAMES.SYNC_META,
    async (job: Job<MetaSyncJobData>) => {
      const startTime = Date.now();
      log.info({ jobId: job.id, data: job.data }, 'Starting Meta sync job');

      try {
        // Determine which integrations to sync
        const activeIntegrations = await getActiveMetaIntegrations(
          job.data.integrationId
        );

        if (activeIntegrations.length === 0) {
          log.info('No active Meta integrations found, skipping sync');
          return { synced: 0 };
        }

        log.info(
          { count: activeIntegrations.length },
          'Found active Meta integrations to sync'
        );

        let totalMetricsInserted = 0;
        let totalErrors = 0;

        for (const integration of activeIntegrations) {
          try {
            await syncIntegration(integration, job.data, log, metaApi);
            totalMetricsInserted++;
          } catch (err) {
            totalErrors++;
            log.error(
              {
                integrationId: integration.id,
                tenantId: integration.tenantId,
                error: err,
              },
              'Failed to sync Meta integration'
            );

            // Update integration with sync error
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
            synced: totalMetricsInserted,
            errors: totalErrors,
            durationMs,
          },
          'Meta sync job completed'
        );

        return {
          synced: totalMetricsInserted,
          errors: totalErrors,
          durationMs,
        };
      } catch (err) {
        log.error({ jobId: job.id, error: err }, 'Meta sync job failed');
        throw err;
      }
    },
    {
      connection,
      concurrency: 3,
      limiter: {
        max: 10,
        duration: 60_000, // Max 10 jobs per minute to respect Meta API rate limits
      },
    }
  );

  worker.on('failed', (job, err) => {
    log.error(
      { jobId: job?.id, error: err.message, attempts: job?.attemptsMade },
      'Meta sync job failed'
    );
  });

  worker.on('completed', (job) => {
    log.debug({ jobId: job.id }, 'Meta sync job completed successfully');
  });

  return worker;
}

/**
 * Fetch active Meta integrations from PostgreSQL.
 */
async function getActiveMetaIntegrations(specificId?: string) {
  if (specificId) {
    return db
      .select()
      .from(integrations)
      .where(
        and(
          eq(integrations.id, specificId),
          eq(integrations.platform, 'meta'),
          eq(integrations.status, 'active')
        )
      );
  }

  return db
    .select()
    .from(integrations)
    .where(
      and(
        eq(integrations.platform, 'meta'),
        eq(integrations.status, 'active')
      )
    );
}

/**
 * Sync a single Meta integration: refresh token, fetch data, and store results.
 */
async function syncIntegration(
  integration: typeof integrations.$inferSelect,
  jobData: MetaSyncJobData,
  log: Logger,
  metaApi: MetaApiService
): Promise<void> {
  const { id: integrationId, tenantId, accountId, accessToken, refreshToken, tokenExpiresAt } = integration;

  log.info(
    { integrationId, tenantId, accountId },
    'Syncing Meta integration'
  );

  // Step 1: Check and refresh OAuth token if needed
  let currentToken = accessToken;
  if (!currentToken) {
    throw new Error('No access token available for integration');
  }

  const isTokenExpired = tokenExpiresAt && tokenExpiresAt < new Date();
  if (isTokenExpired) {
    log.info({ integrationId }, 'Token expired, refreshing');
    currentToken = await metaApi.refreshToken({
      id: integrationId,
      tenantId,
      accountId,
      accessToken,
      refreshToken,
      tokenExpiresAt,
    });

    // Update the token in the database
    await db
      .update(integrations)
      .set({
        accessToken: currentToken,
        tokenExpiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // ~60 days
        updatedAt: new Date(),
      })
      .where(eq(integrations.id, integrationId));
  }

  if (!accountId) {
    throw new Error('No account ID configured for integration');
  }

  // Step 2: Fetch campaign structure (if full sync)
  if (jobData.fullSync) {
    await syncCampaignStructure(
      currentToken,
      accountId,
      integrationId,
      tenantId,
      log,
      metaApi
    );
  }

  // Step 3: Fetch insights for the last 2 days (to capture late-arriving data)
  const now = new Date();
  const dateRange = {
    from: formatDate(subDays(now, 2)),
    to: formatDate(now),
  };

  const insights = await metaApi.getInsights(currentToken, accountId, dateRange);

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
      'Inserted Meta insights into ClickHouse'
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
    'Meta integration sync completed successfully'
  );
}

/**
 * Sync the full campaign/ad set/ad structure from Meta into PostgreSQL.
 */
async function syncCampaignStructure(
  accessToken: string,
  accountId: string,
  integrationId: string,
  tenantId: string,
  log: Logger,
  metaApi: MetaApiService
): Promise<void> {
  log.info({ integrationId }, 'Starting full campaign structure sync');

  // Fetch campaigns
  const metaCampaigns = await metaApi.getCampaigns(accessToken, accountId);

  for (const camp of metaCampaigns) {
    // Upsert campaign in PostgreSQL
    await db
      .insert(campaigns)
      .values({
        tenantId,
        integrationId,
        platform: 'meta',
        externalId: camp.id,
        name: camp.name,
        status: camp.status.toLowerCase(),
        objective: camp.objective,
        dailyBudget: camp.daily_budget,
        lifetimeBudget: camp.lifetime_budget,
        startDate: camp.start_time ? new Date(camp.start_time) : null,
        endDate: camp.stop_time ? new Date(camp.stop_time) : null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [campaigns.tenantId, campaigns.platform, campaigns.externalId],
        set: {
          name: camp.name,
          status: camp.status.toLowerCase(),
          objective: camp.objective,
          dailyBudget: camp.daily_budget,
          lifetimeBudget: camp.lifetime_budget,
          updatedAt: new Date(),
        },
      });

    // Fetch ad sets for this campaign
    const metaAdSets = await metaApi.getAdSets(accessToken, camp.id);

    for (const adSet of metaAdSets) {
      // Look up the parent campaign's internal ID
      const [parentCampaign] = await db
        .select({ id: campaigns.id })
        .from(campaigns)
        .where(
          and(
            eq(campaigns.tenantId, tenantId),
            eq(campaigns.platform, 'meta'),
            eq(campaigns.externalId, camp.id)
          )
        )
        .limit(1);

      if (!parentCampaign) continue;

      await db
        .insert(adSets)
        .values({
          tenantId,
          campaignId: parentCampaign.id,
          platform: 'meta',
          externalId: adSet.id,
          name: adSet.name,
          status: adSet.status.toLowerCase(),
          targeting: adSet.targeting,
          dailyBudget: adSet.daily_budget,
          updatedAt: new Date(),
        })
        .onConflictDoNothing();

      // Fetch ads for this ad set
      const metaAds = await metaApi.getAds(accessToken, adSet.id);

      for (const ad of metaAds) {
        const [parentAdSet] = await db
          .select({ id: adSets.id })
          .from(adSets)
          .where(
            and(
              eq(adSets.tenantId, tenantId),
              eq(adSets.platform, 'meta'),
              eq(adSets.externalId, adSet.id)
            )
          )
          .limit(1);

        if (!parentAdSet) continue;

        await db
          .insert(ads)
          .values({
            tenantId,
            adSetId: parentAdSet.id,
            campaignId: parentCampaign.id,
            platform: 'meta',
            externalId: ad.id,
            name: ad.name,
            status: ad.status.toLowerCase(),
            updatedAt: new Date(),
          })
          .onConflictDoNothing();
      }
    }
  }

  log.info(
    { integrationId, campaigns: metaCampaigns.length },
    'Campaign structure sync completed'
  );
}
