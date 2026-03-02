import { Worker, type Job } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import type { Logger } from 'pino';
import { db, integrations, attributionConfigs, tenants } from '@attribridge/db';
import { clickhouse } from '@attribridge/clickhouse';
import { eq, and } from 'drizzle-orm';
import { formatDate, subDays } from '@attribridge/shared';
import type { Journey, Touchpoint, Conversion, AttributionResult, AttributionModelName } from '@attribridge/shared';
import { FirstTouchModel } from '@attribridge/attribution/src/models/first-touch';
import { LastTouchModel } from '@attribridge/attribution/src/models/last-touch';
import { LinearModel } from '@attribridge/attribution/src/models/linear';
import { TimeDecayModel } from '@attribridge/attribution/src/models/time-decay';
import { PositionBasedModel } from '@attribridge/attribution/src/models/position-based';
import { QUEUE_NAMES } from '../queues/index';

/**
 * Job data for attribution computation jobs.
 */
export interface AttributionJobData {
  /** Optional specific tenant ID to compute attribution for. */
  tenantId?: string;
  /** Number of hours to look back for conversions. Defaults to 24. */
  windowHours?: number;
  /** Specific attribution model to run. If omitted, uses tenant's configured model. */
  model?: AttributionModelName;
}

/**
 * Available attribution model instances, keyed by model name.
 */
const MODELS = {
  first_touch: new FirstTouchModel(),
  last_touch: new LastTouchModel(),
  linear: new LinearModel(),
  time_decay: new TimeDecayModel(),
  position_based: new PositionBasedModel(),
} as const;

/**
 * Creates and returns a BullMQ Worker that processes attribution computation jobs.
 *
 * The worker:
 * 1. Gets all tenants with active integrations (or a specific tenant)
 * 2. For each tenant, retrieves their attribution config
 * 3. Queries recent conversions from ClickHouse
 * 4. For each conversion, reconstructs the visitor's touchpoint journey
 * 5. Runs the configured attribution model(s) from @attribridge/attribution
 * 6. Batch inserts results into ClickHouse attribution_results table
 */
export function createAttributionWorker(
  connection: ConnectionOptions,
  logger: Logger
): Worker {
  const log = logger.child({ worker: 'attribution' });

  const worker = new Worker<AttributionJobData>(
    QUEUE_NAMES.ATTRIBUTION,
    async (job: Job<AttributionJobData>) => {
      const startTime = Date.now();
      const windowHours = job.data.windowHours ?? 24;

      log.info(
        { jobId: job.id, windowHours, tenantId: job.data.tenantId },
        'Starting attribution computation job'
      );

      try {
        // Get tenants to process
        const tenantsToProcess = await getTenantsWithIntegrations(
          job.data.tenantId
        );

        if (tenantsToProcess.length === 0) {
          log.info('No tenants with active integrations found');
          return { processed: 0 };
        }

        log.info(
          { tenantCount: tenantsToProcess.length },
          'Found tenants to process for attribution'
        );

        let totalConversions = 0;
        let totalResults = 0;

        for (const tenant of tenantsToProcess) {
          try {
            const stats = await computeAttributionForTenant(
              tenant.id,
              windowHours,
              job.data.model,
              log
            );
            totalConversions += stats.conversions;
            totalResults += stats.results;
          } catch (err) {
            log.error(
              { tenantId: tenant.id, error: err },
              'Failed to compute attribution for tenant'
            );
          }
        }

        const durationMs = Date.now() - startTime;
        log.info(
          {
            jobId: job.id,
            tenantsProcessed: tenantsToProcess.length,
            totalConversions,
            totalResults,
            durationMs,
          },
          'Attribution computation job completed'
        );

        return {
          tenantsProcessed: tenantsToProcess.length,
          totalConversions,
          totalResults,
          durationMs,
        };
      } catch (err) {
        log.error({ jobId: job.id, error: err }, 'Attribution computation job failed');
        throw err;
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
      'Attribution computation job failed'
    );
  });

  worker.on('completed', (job) => {
    log.debug({ jobId: job.id }, 'Attribution computation job completed successfully');
  });

  return worker;
}

/**
 * Get all tenants that have at least one active integration.
 */
async function getTenantsWithIntegrations(specificTenantId?: string) {
  if (specificTenantId) {
    return db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenants)
      .where(
        and(
          eq(tenants.id, specificTenantId),
          eq(tenants.isActive, true)
        )
      );
  }

  // Get all active tenants that have at least one active integration
  const tenantsWithIntegrations = await db
    .selectDistinct({ id: tenants.id, name: tenants.name })
    .from(tenants)
    .innerJoin(integrations, eq(tenants.id, integrations.tenantId))
    .where(
      and(
        eq(tenants.isActive, true),
        eq(integrations.status, 'active')
      )
    );

  return tenantsWithIntegrations;
}

/**
 * Compute attribution for a single tenant.
 */
async function computeAttributionForTenant(
  tenantId: string,
  windowHours: number,
  overrideModel: AttributionModelName | undefined,
  log: Logger
): Promise<{ conversions: number; results: number }> {
  log.info({ tenantId, windowHours }, 'Computing attribution for tenant');

  // Get attribution config for this tenant
  const [config] = await db
    .select()
    .from(attributionConfigs)
    .where(eq(attributionConfigs.tenantId, tenantId))
    .limit(1);

  const modelName = overrideModel ?? (config?.defaultModel as AttributionModelName) ?? 'last_touch';
  const lookbackDays = config?.lookbackWindowDays ?? 30;
  const conversionEvents = (config?.conversionEvents as string[]) ?? ['purchase', 'signup', 'lead'];

  const model = MODELS[modelName as keyof typeof MODELS];
  if (!model) {
    log.warn({ tenantId, modelName }, 'Unknown attribution model, falling back to last_touch');
  }
  const attributionModel = model ?? MODELS.last_touch;

  // Query conversions from ClickHouse for the computation window
  const now = new Date();
  const windowStart = new Date(now.getTime() - windowHours * 60 * 60 * 1000);
  const dateFrom = formatDate(windowStart);
  const dateTo = formatDate(now);

  const conversionsResult = await clickhouse.query({
    query: `
      SELECT
        conversion_id,
        visitor_id,
        conversion_type,
        conversion_timestamp,
        revenue
      FROM conversions
      WHERE tenant_id = {tenantId:UUID}
        AND conversion_date >= {dateFrom:Date}
        AND conversion_date <= {dateTo:Date}
        AND conversion_type IN ({conversionEvents:Array(String)})
      ORDER BY conversion_timestamp
    `,
    query_params: {
      tenantId,
      dateFrom,
      dateTo,
      conversionEvents,
    },
    format: 'JSONEachRow',
  });

  interface ConversionRow {
    conversion_id: string;
    visitor_id: string;
    conversion_type: string;
    conversion_timestamp: string;
    revenue: number;
  }

  const conversions = await conversionsResult.json<ConversionRow[]>();

  if (conversions.length === 0) {
    log.info({ tenantId, dateFrom, dateTo }, 'No conversions found in window');
    return { conversions: 0, results: 0 };
  }

  log.info(
    { tenantId, conversionsFound: conversions.length },
    'Found conversions to attribute'
  );

  // For each conversion, get the visitor's touchpoint journey and run attribution
  const allResults: Array<AttributionResult & {
    tenantId: string;
    visitorId: string;
    conversionDate: string;
    conversionType: string;
    model: string;
    platform: string;
    source: string;
    campaignId: string;
    adSetId: string;
    adId: string;
    creativeId: string;
  }> = [];

  for (const conv of conversions) {
    const conversionTimestamp = new Date(conv.conversion_timestamp);
    const lookbackStart = subDays(conversionTimestamp, lookbackDays);

    // Get touchpoints for this visitor within the lookback window
    const touchpointsResult = await clickhouse.query({
      query: `
        SELECT
          event_id,
          event_timestamp,
          platform,
          source,
          medium,
          campaign_id,
          ad_set_id,
          ad_id,
          creative_id,
          source AS channel
        FROM events
        WHERE tenant_id = {tenantId:UUID}
          AND visitor_id = {visitorId:String}
          AND event_timestamp >= {lookbackStart:DateTime}
          AND event_timestamp <= {conversionTimestamp:DateTime}
        ORDER BY event_timestamp
      `,
      query_params: {
        tenantId,
        visitorId: conv.visitor_id,
        lookbackStart: lookbackStart.toISOString(),
        conversionTimestamp: conv.conversion_timestamp,
      },
      format: 'JSONEachRow',
    });

    interface TouchpointRow {
      event_id: string;
      event_timestamp: string;
      platform: string;
      source: string;
      medium: string;
      campaign_id: string;
      ad_set_id: string;
      ad_id: string;
      creative_id: string;
      channel: string;
    }

    const touchpointRows = await touchpointsResult.json<TouchpointRow[]>();

    if (touchpointRows.length === 0) {
      continue; // No touchpoints found for this conversion
    }

    // Build the journey
    const touchpoints: Touchpoint[] = touchpointRows.map((tp) => ({
      eventId: tp.event_id,
      timestamp: new Date(tp.event_timestamp),
      platform: tp.platform,
      source: tp.source,
      medium: tp.medium,
      campaignId: tp.campaign_id || undefined,
      adSetId: tp.ad_set_id || undefined,
      adId: tp.ad_id || undefined,
      creativeId: tp.creative_id || undefined,
      channel: tp.channel || tp.source,
    }));

    const conversion: Conversion = {
      conversionId: conv.conversion_id,
      visitorId: conv.visitor_id,
      timestamp: conversionTimestamp,
      type: conv.conversion_type,
      revenue: conv.revenue,
    };

    const journey: Journey = {
      visitorId: conv.visitor_id,
      touchpoints,
      conversion,
    };

    // Run the attribution model
    const results = attributionModel.compute(journey);

    // Enrich results with metadata for ClickHouse insertion
    for (const result of results) {
      const matchingTouchpoint = touchpointRows.find(
        (tp) => tp.event_id === result.touchpointEventId
      );

      allResults.push({
        ...result,
        tenantId,
        visitorId: conv.visitor_id,
        conversionDate: formatDate(conversionTimestamp),
        conversionType: conv.conversion_type,
        model: attributionModel.name,
        platform: matchingTouchpoint?.platform ?? '',
        source: matchingTouchpoint?.source ?? '',
        campaignId: matchingTouchpoint?.campaign_id ?? '',
        adSetId: matchingTouchpoint?.ad_set_id ?? '',
        adId: matchingTouchpoint?.ad_id ?? '',
        creativeId: matchingTouchpoint?.creative_id ?? '',
      });
    }
  }

  // Batch insert attribution results into ClickHouse
  if (allResults.length > 0) {
    await clickhouse.insert({
      table: 'attribution_results',
      values: allResults.map((r) => ({
        tenant_id: r.tenantId,
        conversion_id: r.conversionId,
        conversion_date: r.conversionDate,
        conversion_type: r.conversionType,
        visitor_id: r.visitorId,
        touchpoint_event_id: r.touchpointEventId,
        model: r.model,
        credit: r.credit,
        attributed_revenue: r.attributedRevenue,
        touchpoint_position: r.touchpointPosition,
        journey_length: r.journeyLength,
        platform: r.platform,
        source: r.source,
        campaign_id: r.campaignId,
        ad_set_id: r.adSetId,
        ad_id: r.adId,
        creative_id: r.creativeId,
      })),
      format: 'JSONEachRow',
    });

    log.info(
      {
        tenantId,
        conversions: conversions.length,
        attributionResults: allResults.length,
        model: attributionModel.name,
      },
      'Attribution results inserted into ClickHouse'
    );
  }

  return {
    conversions: conversions.length,
    results: allResults.length,
  };
}
