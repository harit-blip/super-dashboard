import { Worker, type Job } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import type { Logger } from 'pino';
import { db, integrations, creatives, tenants } from '@attribridge/db';
import { clickhouse } from '@attribridge/clickhouse';
import { eq, and } from 'drizzle-orm';
import { formatDate, subDays } from '@attribridge/shared';
import { MetaApiService } from '../services/meta-api.service';
import { GoogleAdsApiService } from '../services/google-api.service';
import { TikTokApiService } from '../services/tiktok-api.service';
import { QUEUE_NAMES } from '../queues/index';

/**
 * Job data for creative analysis jobs.
 */
export interface CreativeAnalysisJobData {
  /** The type of job to run. */
  type: 'sync_assets' | 'fatigue_detection';
  /** Optional specific tenant ID. If omitted, processes all active tenants. */
  tenantId?: string;
  /** Optional platform filter. */
  platform?: 'meta' | 'google_ads' | 'tiktok';
}

/**
 * Represents a creative performance time series data point for fatigue detection.
 */
interface CreativePerformancePoint {
  creative_id: string;
  date: string;
  impressions: number;
  clicks: number;
  ctr: number;
  conversions: number;
  spend: number;
}

/**
 * Fatigue detection result for a single creative.
 */
interface FatigueResult {
  creativeId: string;
  platform: string;
  tenantId: string;
  isFatigued: boolean;
  fatigueScore: number;
  ctrDeclinePct: number;
  peakCtr: number;
  currentCtr: number;
  daysSincePeak: number;
}

/**
 * Creates and returns a BullMQ Worker that processes creative analysis jobs.
 *
 * Supports two job types:
 *
 * 1. Sync Assets: Fetches creative thumbnails, media URLs, and metadata
 *    from ad platforms (Meta, Google, TikTok) and stores them in PostgreSQL.
 *
 * 2. Fatigue Detection: Analyzes creative performance over time to detect
 *    ads showing signs of creative fatigue (declining CTR, increasing CPA).
 */
export function createCreativeAnalysisWorker(
  connection: ConnectionOptions,
  logger: Logger
): Worker {
  const log = logger.child({ worker: 'creative-analysis' });
  const metaApi = new MetaApiService(logger);
  const googleApi = new GoogleAdsApiService(logger);
  const tiktokApi = new TikTokApiService(logger);

  const worker = new Worker<CreativeAnalysisJobData>(
    QUEUE_NAMES.CREATIVE_ANALYSIS,
    async (job: Job<CreativeAnalysisJobData>) => {
      const startTime = Date.now();
      log.info({ jobId: job.id, type: job.data.type }, 'Starting creative analysis job');

      try {
        if (job.data.type === 'sync_assets') {
          return await syncCreativeAssets(job.data, log, metaApi, googleApi, tiktokApi);
        } else if (job.data.type === 'fatigue_detection') {
          return await detectCreativeFatigue(job.data, log);
        } else {
          throw new Error(`Unknown creative analysis job type: ${job.data.type}`);
        }
      } catch (err) {
        log.error({ jobId: job.id, error: err }, 'Creative analysis job failed');
        throw err;
      } finally {
        const durationMs = Date.now() - startTime;
        log.info({ jobId: job.id, durationMs }, 'Creative analysis job finished');
      }
    },
    {
      connection,
      concurrency: 2,
    }
  );

  worker.on('failed', (job, err) => {
    log.error(
      { jobId: job?.id, error: err.message, attempts: job?.attemptsMade },
      'Creative analysis job failed'
    );
  });

  worker.on('completed', (job) => {
    log.debug({ jobId: job.id }, 'Creative analysis job completed successfully');
  });

  return worker;
}

/**
 * Sync creative assets from ad platforms into PostgreSQL.
 */
async function syncCreativeAssets(
  jobData: CreativeAnalysisJobData,
  log: Logger,
  metaApi: MetaApiService,
  googleApi: GoogleAdsApiService,
  tiktokApi: TikTokApiService
): Promise<{ synced: number; errors: number }> {
  let totalSynced = 0;
  let totalErrors = 0;

  // Build integration query
  const conditions = [eq(integrations.status, 'active')];
  if (jobData.tenantId) {
    conditions.push(eq(integrations.tenantId, jobData.tenantId));
  }
  if (jobData.platform) {
    conditions.push(eq(integrations.platform, jobData.platform));
  }

  const activeIntegrations = await db
    .select()
    .from(integrations)
    .where(and(...conditions));

  log.info(
    { count: activeIntegrations.length },
    'Found integrations for creative asset sync'
  );

  for (const integration of activeIntegrations) {
    try {
      const token = integration.accessToken;
      if (!token || !integration.accountId) {
        log.warn(
          { integrationId: integration.id },
          'Skipping integration without token or account ID'
        );
        continue;
      }

      let syncedCount = 0;

      if (integration.platform === 'meta') {
        // Fetch Meta creatives
        // First get ad IDs, then fetch their creatives
        const metaCreatives = await metaApi.getCreatives(token, []);
        for (const creative of metaCreatives) {
          await db
            .insert(creatives)
            .values({
              tenantId: integration.tenantId,
              platform: 'meta',
              externalId: creative.id,
              type: creative.object_type === 'VIDEO' ? 'video' : 'image',
              title: creative.title ?? null,
              body: creative.body ?? null,
              thumbnailUrl: creative.thumbnail_url ?? null,
              mediaUrl: creative.image_url ?? creative.video_url ?? null,
              ctaType: creative.call_to_action_type ?? null,
              updatedAt: new Date(),
            })
            .onConflictDoNothing();
          syncedCount++;
        }
      } else if (integration.platform === 'google_ads') {
        // Fetch Google Ads creatives
        const googleCreatives = await googleApi.getCreatives(
          token,
          integration.accountId,
          []
        );
        for (const creative of googleCreatives) {
          await db
            .insert(creatives)
            .values({
              tenantId: integration.tenantId,
              platform: 'google_ads',
              externalId: creative.id,
              type: creative.type === 'VIDEO_AD' ? 'video' : 'image',
              title: creative.headlines?.[0] ?? null,
              body: creative.descriptions?.[0] ?? null,
              thumbnailUrl: null,
              mediaUrl: creative.imageUrl ?? creative.videoUrl ?? null,
              ctaType: null,
              updatedAt: new Date(),
            })
            .onConflictDoNothing();
          syncedCount++;
        }
      } else if (integration.platform === 'tiktok') {
        // Fetch TikTok creatives
        const tiktokCreatives = await tiktokApi.getCreatives(
          token,
          integration.accountId,
          []
        );
        for (const creative of tiktokCreatives) {
          await db
            .insert(creatives)
            .values({
              tenantId: integration.tenantId,
              platform: 'tiktok',
              externalId: creative.creative_id,
              type: creative.creative_type === 'VIDEO' ? 'video' : 'image',
              title: creative.title ?? null,
              body: creative.text ?? null,
              thumbnailUrl: creative.thumbnail_url ?? null,
              mediaUrl: creative.image_url ?? creative.video_url ?? null,
              ctaType: creative.call_to_action ?? null,
              updatedAt: new Date(),
            })
            .onConflictDoNothing();
          syncedCount++;
        }
      }

      totalSynced += syncedCount;
      log.info(
        {
          integrationId: integration.id,
          platform: integration.platform,
          syncedCount,
        },
        'Creative assets synced for integration'
      );
    } catch (err) {
      totalErrors++;
      log.error(
        { integrationId: integration.id, error: err },
        'Failed to sync creative assets for integration'
      );
    }
  }

  return { synced: totalSynced, errors: totalErrors };
}

/**
 * Detect creative fatigue across active creatives.
 *
 * Creative fatigue is detected by analyzing the CTR trend over the last
 * 14 days compared to the initial 7-day performance period. A creative
 * is considered fatigued if its recent CTR has declined by more than 30%
 * from its peak.
 */
async function detectCreativeFatigue(
  jobData: CreativeAnalysisJobData,
  log: Logger
): Promise<{ analyzed: number; fatigued: number; results: FatigueResult[] }> {
  const now = new Date();
  const dateFrom = formatDate(subDays(now, 30)); // Analyze last 30 days
  const dateTo = formatDate(now);

  // Build tenant filter
  const tenantFilter = jobData.tenantId
    ? `AND tenant_id = '${jobData.tenantId}'`
    : '';

  const platformFilter = jobData.platform
    ? `AND platform = '${jobData.platform}'`
    : '';

  // Get daily performance per creative
  const result = await clickhouse.query({
    query: `
      SELECT
        creative_id,
        platform,
        tenant_id,
        date,
        sum(impressions) AS impressions,
        sum(clicks) AS clicks,
        if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0) AS ctr,
        sum(platform_conversions) AS conversions,
        sum(spend) AS spend
      FROM ad_metrics_daily
      WHERE date >= {dateFrom:Date}
        AND date <= {dateTo:Date}
        AND creative_id != ''
        AND creative_id IS NOT NULL
        ${tenantFilter}
        ${platformFilter}
      GROUP BY creative_id, platform, tenant_id, date
      HAVING sum(impressions) > 100
      ORDER BY creative_id, date
    `,
    query_params: { dateFrom, dateTo },
    format: 'JSONEachRow',
  });

  const performanceData = await result.json<(CreativePerformancePoint & { tenant_id: string; platform: string })[]>();

  if (performanceData.length === 0) {
    log.info('No creative performance data found for fatigue detection');
    return { analyzed: 0, fatigued: 0, results: [] };
  }

  // Group by creative ID
  const creativeGroups = new Map<string, (CreativePerformancePoint & { tenant_id: string; platform: string })[]>();
  for (const row of performanceData) {
    const key = `${row.tenant_id}:${row.creative_id}`;
    if (!creativeGroups.has(key)) {
      creativeGroups.set(key, []);
    }
    creativeGroups.get(key)!.push(row);
  }

  const fatigueResults: FatigueResult[] = [];

  for (const [_key, dataPoints] of creativeGroups) {
    if (dataPoints.length < 7) {
      continue; // Need at least 7 days of data
    }

    // Find peak CTR (using 3-day rolling average for stability)
    let peakCtr = 0;
    let peakIndex = 0;

    for (let i = 2; i < dataPoints.length; i++) {
      const avgCtr = (dataPoints[i - 2]!.ctr + dataPoints[i - 1]!.ctr + dataPoints[i]!.ctr) / 3;
      if (avgCtr > peakCtr) {
        peakCtr = avgCtr;
        peakIndex = i;
      }
    }

    // Calculate current CTR (last 3 days average)
    const recentDays = dataPoints.slice(-3);
    const currentCtr = recentDays.reduce((sum, d) => sum + d.ctr, 0) / recentDays.length;

    // Calculate decline percentage
    const ctrDeclinePct = peakCtr > 0
      ? ((peakCtr - currentCtr) / peakCtr) * 100
      : 0;

    // Days since peak
    const peakDate = new Date(dataPoints[peakIndex]!.date);
    const daysSincePeak = Math.floor(
      (now.getTime() - peakDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Fatigue score: 0-100, higher = more fatigued
    // Factors: CTR decline %, days since peak, total impressions volume
    const fatigueScore = Math.min(
      100,
      Math.max(0, ctrDeclinePct * 0.6 + Math.min(daysSincePeak, 30) * 1.0)
    );

    const isFatigued = ctrDeclinePct > 30 && daysSincePeak > 5;

    const firstRow = dataPoints[0]!;
    fatigueResults.push({
      creativeId: firstRow.creative_id,
      platform: firstRow.platform,
      tenantId: firstRow.tenant_id,
      isFatigued,
      fatigueScore: Math.round(fatigueScore * 100) / 100,
      ctrDeclinePct: Math.round(ctrDeclinePct * 100) / 100,
      peakCtr: Math.round(peakCtr * 100) / 100,
      currentCtr: Math.round(currentCtr * 100) / 100,
      daysSincePeak,
    });
  }

  const fatiguedCount = fatigueResults.filter((r) => r.isFatigued).length;

  log.info(
    {
      analyzed: creativeGroups.size,
      fatigued: fatiguedCount,
      topFatigued: fatigueResults
        .filter((r) => r.isFatigued)
        .sort((a, b) => b.fatigueScore - a.fatigueScore)
        .slice(0, 10)
        .map((r) => ({
          creativeId: r.creativeId,
          platform: r.platform,
          fatigueScore: r.fatigueScore,
          ctrDecline: `${r.ctrDeclinePct}%`,
        })),
    },
    'Creative fatigue detection completed'
  );

  return {
    analyzed: creativeGroups.size,
    fatigued: fatiguedCount,
    results: fatigueResults,
  };
}
