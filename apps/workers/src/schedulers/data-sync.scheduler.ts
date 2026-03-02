import type { Logger } from 'pino';
import type { Queues } from '../queues/index';

/**
 * Registers repeatable jobs for syncing data from ad platforms (Meta, Google Ads, TikTok).
 *
 * Schedule overview:
 * - Incremental metrics sync: every 15 minutes (fetches last 2 days of metrics)
 * - Full structure sync: every 1 hour (campaigns, ad sets/groups, ads)
 * - Creative asset sync: every 6 hours (thumbnails, media URLs, metadata)
 *
 * All sync jobs are registered as repeatable jobs via BullMQ. If a job with the
 * same repeat key already exists, BullMQ will not create a duplicate.
 */
export async function registerDataSyncSchedulers(
  queues: Queues,
  logger: Logger
): Promise<void> {
  const log = logger.child({ scheduler: 'data-sync' });

  // -----------------------------------------------------------------------
  // Incremental metrics sync: every 15 minutes
  // Fetches the last 2 days of ad metrics to capture late-arriving data
  // -----------------------------------------------------------------------

  await queues.syncMetaQueue.upsertJobScheduler(
    'sync-meta-incremental',
    { every: 15 * 60 * 1000 },
    {
      name: 'sync-meta-incremental',
      data: { fullSync: false },
    }
  );
  log.info('Registered Meta incremental sync (every 15 minutes)');

  await queues.syncGoogleQueue.upsertJobScheduler(
    'sync-google-incremental',
    { every: 15 * 60 * 1000 },
    {
      name: 'sync-google-incremental',
      data: { fullSync: false },
    }
  );
  log.info('Registered Google Ads incremental sync (every 15 minutes)');

  await queues.syncTiktokQueue.upsertJobScheduler(
    'sync-tiktok-incremental',
    { every: 15 * 60 * 1000 },
    {
      name: 'sync-tiktok-incremental',
      data: { fullSync: false },
    }
  );
  log.info('Registered TikTok incremental sync (every 15 minutes)');

  // -----------------------------------------------------------------------
  // Full structure sync: every 1 hour
  // Syncs campaign hierarchy (campaigns -> ad sets/groups -> ads)
  // -----------------------------------------------------------------------

  await queues.syncMetaQueue.upsertJobScheduler(
    'sync-meta-full-structure',
    { every: 60 * 60 * 1000 },
    {
      name: 'sync-meta-full-structure',
      data: { fullSync: true },
    }
  );
  log.info('Registered Meta full structure sync (every 1 hour)');

  await queues.syncGoogleQueue.upsertJobScheduler(
    'sync-google-full-structure',
    { every: 60 * 60 * 1000 },
    {
      name: 'sync-google-full-structure',
      data: { fullSync: true },
    }
  );
  log.info('Registered Google Ads full structure sync (every 1 hour)');

  await queues.syncTiktokQueue.upsertJobScheduler(
    'sync-tiktok-full-structure',
    { every: 60 * 60 * 1000 },
    {
      name: 'sync-tiktok-full-structure',
      data: { fullSync: true },
    }
  );
  log.info('Registered TikTok full structure sync (every 1 hour)');

  // -----------------------------------------------------------------------
  // Creative asset sync: every 6 hours
  // Fetches creative thumbnails, media URLs, and metadata
  // -----------------------------------------------------------------------

  await queues.creativeAnalysisQueue.upsertJobScheduler(
    'creative-asset-sync',
    { every: 6 * 60 * 60 * 1000 },
    {
      name: 'creative-asset-sync',
      data: { type: 'sync_assets' },
    }
  );
  log.info('Registered creative asset sync (every 6 hours)');

  log.info('All data sync schedulers registered successfully');
}
