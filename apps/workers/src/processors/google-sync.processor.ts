import { Worker, type Job } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import type { Logger } from 'pino';
import { db, integrations, campaigns, adSets, ads } from '@attribridge/db';
import { clickhouse } from '@attribridge/clickhouse';
import { eq, and } from 'drizzle-orm';
import { formatDate, subDays } from '@attribridge/shared';
import { GoogleAdsApiService } from '../services/google-api.service';
import { QUEUE_NAMES } from '../queues/index';

/**
 * Job data for Google Ads sync jobs.
 */
export interface GoogleSyncJobData {
  /** Optional specific integration ID to sync. If omitted, syncs all active Google integrations. */
  integrationId?: string;
  /** Whether to perform a full structure sync (campaigns, ad groups, ads). */
  fullSync?: boolean;
  /** Whether to sync creative assets. */
  syncCreatives?: boolean;
}

/**
 * Creates and returns a BullMQ Worker that processes Google Ads sync jobs.
 *
 * The worker:
 * 1. Fetches all active Google Ads integrations from PostgreSQL
 * 2. For each integration, checks/refreshes OAuth tokens
 * 3. Calls Google Ads API to fetch campaigns, ad groups, ads, and metrics
 * 4. Transforms responses to the normalized ad_metrics_daily schema
 * 5. Batch inserts metrics into ClickHouse
 * 6. Upserts campaign structures in PostgreSQL
 * 7. Updates the integration's lastSyncAt timestamp
 */
export function createGoogleSyncWorker(
  connection: ConnectionOptions,
  logger: Logger
): Worker {
  const log = logger.child({ worker: 'google-sync' });
  const googleApi = new GoogleAdsApiService(logger);

  const worker = new Worker<GoogleSyncJobData>(
    QUEUE_NAMES.SYNC_GOOGLE,
    async (job: Job<GoogleSyncJobData>) => {
      const startTime = Date.now();
      log.info({ jobId: job.id, data: job.data }, 'Starting Google Ads sync job');

      try {
        // Determine which integrations to sync
        const activeIntegrations = await getActiveGoogleIntegrations(
          job.data.integrationId
        );

        if (activeIntegrations.length === 0) {
          log.info('No active Google Ads integrations found, skipping sync');
          return { synced: 0 };
        }

        log.info(
          { count: activeIntegrations.length },
          'Found active Google Ads integrations to sync'
        );

        let totalSynced = 0;
        let totalErrors = 0;

        for (const integration of activeIntegrations) {
          try {
            await syncGoogleIntegration(integration, job.data, log, googleApi);
            totalSynced++;
          } catch (err) {
            totalErrors++;
            log.error(
              {
                integrationId: integration.id,
                tenantId: integration.tenantId,
                error: err,
              },
              'Failed to sync Google Ads integration'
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
          'Google Ads sync job completed'
        );

        return { synced: totalSynced, errors: totalErrors, durationMs };
      } catch (err) {
        log.error({ jobId: job.id, error: err }, 'Google Ads sync job failed');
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
      'Google Ads sync job failed'
    );
  });

  worker.on('completed', (job) => {
    log.debug({ jobId: job.id }, 'Google Ads sync job completed successfully');
  });

  return worker;
}

/**
 * Fetch active Google Ads integrations from PostgreSQL.
 */
async function getActiveGoogleIntegrations(specificId?: string) {
  if (specificId) {
    return db
      .select()
      .from(integrations)
      .where(
        and(
          eq(integrations.id, specificId),
          eq(integrations.platform, 'google_ads'),
          eq(integrations.status, 'active')
        )
      );
  }

  return db
    .select()
    .from(integrations)
    .where(
      and(
        eq(integrations.platform, 'google_ads'),
        eq(integrations.status, 'active')
      )
    );
}

/**
 * Sync a single Google Ads integration: refresh token, fetch data, and store results.
 */
async function syncGoogleIntegration(
  integration: typeof integrations.$inferSelect,
  jobData: GoogleSyncJobData,
  log: Logger,
  googleApi: GoogleAdsApiService
): Promise<void> {
  const { id: integrationId, tenantId, accountId, accessToken, refreshToken, tokenExpiresAt } = integration;

  log.info(
    { integrationId, tenantId, accountId },
    'Syncing Google Ads integration'
  );

  // Step 1: Check and refresh OAuth token if needed
  // Google tokens expire every ~60 minutes, so we always refresh
  let currentToken = accessToken;
  if (!currentToken) {
    throw new Error('No access token available for integration');
  }

  const isTokenExpired = tokenExpiresAt && tokenExpiresAt < new Date();
  if (isTokenExpired || !tokenExpiresAt) {
    log.info({ integrationId }, 'Token expired or missing expiry, refreshing');
    currentToken = await googleApi.refreshToken({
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
        tokenExpiresAt: new Date(Date.now() + 55 * 60 * 1000), // ~55 minutes
        updatedAt: new Date(),
      })
      .where(eq(integrations.id, integrationId));
  }

  if (!accountId) {
    throw new Error('No account ID (customer ID) configured for integration');
  }

  // Step 2: Fetch campaign structure (if full sync)
  if (jobData.fullSync) {
    await syncGoogleCampaignStructure(
      currentToken,
      accountId,
      integrationId,
      tenantId,
      log,
      googleApi
    );
  }

  // Step 3: Fetch insights for the last 2 days
  const now = new Date();
  const dateRange = {
    from: formatDate(subDays(now, 2)),
    to: formatDate(now),
  };

  const insights = await googleApi.getInsights(currentToken, accountId, dateRange);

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
      'Inserted Google Ads insights into ClickHouse'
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
    'Google Ads integration sync completed successfully'
  );
}

/**
 * Sync the full campaign/ad group/ad structure from Google Ads into PostgreSQL.
 */
async function syncGoogleCampaignStructure(
  accessToken: string,
  customerId: string,
  integrationId: string,
  tenantId: string,
  log: Logger,
  googleApi: GoogleAdsApiService
): Promise<void> {
  log.info({ integrationId }, 'Starting full Google Ads campaign structure sync');

  const googleCampaigns = await googleApi.getCampaigns(accessToken, customerId);

  for (const camp of googleCampaigns) {
    // Upsert campaign in PostgreSQL
    await db
      .insert(campaigns)
      .values({
        tenantId,
        integrationId,
        platform: 'google_ads',
        externalId: camp.id,
        name: camp.name,
        status: camp.status.toLowerCase(),
        objective: camp.advertisingChannelType,
        dailyBudget: camp.budget
          ? String(Number(camp.budget.amountMicros) / 1_000_000)
          : null,
        startDate: camp.startDate ? new Date(camp.startDate) : null,
        endDate: camp.endDate ? new Date(camp.endDate) : null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [campaigns.tenantId, campaigns.platform, campaigns.externalId],
        set: {
          name: camp.name,
          status: camp.status.toLowerCase(),
          objective: camp.advertisingChannelType,
          updatedAt: new Date(),
        },
      });

    // Fetch ad groups for this campaign
    const googleAdGroups = await googleApi.getAdGroups(
      accessToken,
      customerId,
      camp.id
    );

    for (const adGroup of googleAdGroups) {
      const [parentCampaign] = await db
        .select({ id: campaigns.id })
        .from(campaigns)
        .where(
          and(
            eq(campaigns.tenantId, tenantId),
            eq(campaigns.platform, 'google_ads'),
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
          platform: 'google_ads',
          externalId: adGroup.id,
          name: adGroup.name,
          status: adGroup.status.toLowerCase(),
          targeting: adGroup.targeting ?? {},
          dailyBudget: adGroup.cpcBidMicros
            ? String(Number(adGroup.cpcBidMicros) / 1_000_000)
            : null,
          updatedAt: new Date(),
        })
        .onConflictDoNothing();

      // Fetch ads for this ad group
      const googleAds = await googleApi.getAds(
        accessToken,
        customerId,
        adGroup.id
      );

      for (const ad of googleAds) {
        const [parentAdGroup] = await db
          .select({ id: adSets.id })
          .from(adSets)
          .where(
            and(
              eq(adSets.tenantId, tenantId),
              eq(adSets.platform, 'google_ads'),
              eq(adSets.externalId, adGroup.id)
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
            platform: 'google_ads',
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
    { integrationId, campaigns: googleCampaigns.length },
    'Google Ads campaign structure sync completed'
  );
}
