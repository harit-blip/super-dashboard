import { Worker, type Job } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';
import type { Logger } from 'pino';
import { db, integrations, tenants } from '@attribridge/db';
import { clickhouse } from '@attribridge/clickhouse';
import { eq, and } from 'drizzle-orm';
import { formatDate, subDays } from '@attribridge/shared';
import { AnomalyDetector, type Anomaly, type TimeSeriesPoint } from '@attribridge/ai/src/anomaly-detection';
import { Forecaster, type ForecastResult } from '@attribridge/ai/src/forecasting';
import { QUEUE_NAMES } from '../queues/index';

/**
 * Job data for AI insights jobs.
 */
export interface AIInsightsJobData {
  /** The type of job to run. */
  type: 'anomaly_detection' | 'forecasting';
  /** Optional specific tenant ID. If omitted, processes all active tenants. */
  tenantId?: string;
  /** Number of days of historical data to analyze. Defaults to 60. */
  lookbackDays?: number;
  /** For forecasting: number of days to forecast ahead. Defaults to 30. */
  forecastDays?: number;
  /** For forecasting: specific metric to forecast. */
  metric?: string;
}

/**
 * Metrics to analyze for anomaly detection.
 */
const MONITORED_METRICS = ['spend', 'impressions', 'clicks', 'conversions', 'revenue', 'ctr', 'cpc', 'roas'] as const;

/**
 * SQL expressions for computing each metric from the ad_metrics_daily table.
 */
const METRIC_EXPRESSIONS: Record<string, string> = {
  spend: 'sum(spend)',
  impressions: 'sum(impressions)',
  clicks: 'sum(clicks)',
  conversions: 'sum(platform_conversions)',
  revenue: 'sum(platform_conversion_value)',
  ctr: 'if(sum(impressions) > 0, sum(clicks) / sum(impressions) * 100, 0)',
  cpc: 'if(sum(clicks) > 0, sum(spend) / sum(clicks), 0)',
  roas: 'if(sum(spend) > 0, sum(platform_conversion_value) / sum(spend), 0)',
};

/**
 * Creates and returns a BullMQ Worker that processes AI insights jobs.
 *
 * Supports two job types:
 *
 * 1. Anomaly Detection: Analyzes 60 days of daily metrics across all
 *    monitored KPIs using the Z-score-based anomaly detector from
 *    @attribridge/ai. Detected anomalies are stored in PostgreSQL.
 *
 * 2. Forecasting (on-demand): Uses Holt-Winters time series forecasting
 *    for a specific metric. Returns forecast with confidence intervals.
 */
export function createAIInsightsWorker(
  connection: ConnectionOptions,
  logger: Logger
): Worker {
  const log = logger.child({ worker: 'ai-insights' });
  const anomalyDetector = new AnomalyDetector();
  const forecaster = new Forecaster();

  const worker = new Worker<AIInsightsJobData>(
    QUEUE_NAMES.AI_INSIGHTS,
    async (job: Job<AIInsightsJobData>) => {
      const startTime = Date.now();
      log.info({ jobId: job.id, type: job.data.type }, 'Starting AI insights job');

      try {
        if (job.data.type === 'anomaly_detection') {
          return await runAnomalyDetection(job.data, log, anomalyDetector);
        } else if (job.data.type === 'forecasting') {
          return await runForecasting(job.data, log, forecaster);
        } else {
          throw new Error(`Unknown AI insights job type: ${job.data.type}`);
        }
      } catch (err) {
        log.error({ jobId: job.id, error: err }, 'AI insights job failed');
        throw err;
      } finally {
        const durationMs = Date.now() - startTime;
        log.info({ jobId: job.id, durationMs }, 'AI insights job finished');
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
      'AI insights job failed'
    );
  });

  worker.on('completed', (job) => {
    log.debug({ jobId: job.id }, 'AI insights job completed successfully');
  });

  return worker;
}

/**
 * Run anomaly detection across all active tenants.
 */
async function runAnomalyDetection(
  jobData: AIInsightsJobData,
  log: Logger,
  detector: AnomalyDetector
): Promise<{ tenantsProcessed: number; totalAnomalies: number }> {
  const lookbackDays = jobData.lookbackDays ?? 60;

  // Get tenants to process
  const activeTenantsQuery = jobData.tenantId
    ? db
        .select({ id: tenants.id, name: tenants.name })
        .from(tenants)
        .where(and(eq(tenants.id, jobData.tenantId), eq(tenants.isActive, true)))
    : db
        .selectDistinct({ id: tenants.id, name: tenants.name })
        .from(tenants)
        .innerJoin(integrations, eq(tenants.id, integrations.tenantId))
        .where(
          and(eq(tenants.isActive, true), eq(integrations.status, 'active'))
        );

  const activeTenants = await activeTenantsQuery;

  if (activeTenants.length === 0) {
    log.info('No active tenants found for anomaly detection');
    return { tenantsProcessed: 0, totalAnomalies: 0 };
  }

  log.info(
    { tenantCount: activeTenants.length, lookbackDays },
    'Running anomaly detection for tenants'
  );

  let totalAnomalies = 0;

  for (const tenant of activeTenants) {
    try {
      const anomalies = await detectAnomaliesForTenant(
        tenant.id,
        lookbackDays,
        log,
        detector
      );
      totalAnomalies += anomalies.length;

      if (anomalies.length > 0) {
        // Store anomalies in PostgreSQL
        // TODO: Create an anomalies table in @attribridge/db and insert records here.
        // For now, we log the anomalies for observability.
        log.info(
          {
            tenantId: tenant.id,
            anomalyCount: anomalies.length,
            anomalies: anomalies.map((a) => ({
              date: a.date,
              metric: a.metric,
              severity: a.severity,
              direction: a.direction,
              deviation: a.deviation,
            })),
          },
          'Anomalies detected for tenant'
        );
      }
    } catch (err) {
      log.error(
        { tenantId: tenant.id, error: err },
        'Failed to run anomaly detection for tenant'
      );
    }
  }

  return {
    tenantsProcessed: activeTenants.length,
    totalAnomalies,
  };
}

/**
 * Detect anomalies across all monitored metrics for a single tenant.
 */
async function detectAnomaliesForTenant(
  tenantId: string,
  lookbackDays: number,
  log: Logger,
  detector: AnomalyDetector
): Promise<Anomaly[]> {
  const now = new Date();
  const dateFrom = formatDate(subDays(now, lookbackDays));
  const dateTo = formatDate(now);

  const allAnomalies: Anomaly[] = [];

  for (const metric of MONITORED_METRICS) {
    const expression = METRIC_EXPRESSIONS[metric];
    if (!expression) continue;

    // Query daily time series for this metric
    const result = await clickhouse.query({
      query: `
        SELECT
          toString(date) AS date,
          ${expression} AS value
        FROM ad_metrics_daily
        WHERE tenant_id = {tenantId:UUID}
          AND date >= {dateFrom:Date}
          AND date <= {dateTo:Date}
        GROUP BY date
        ORDER BY date
      `,
      query_params: { tenantId, dateFrom, dateTo },
      format: 'JSONEachRow',
    });

    const series = await result.json<TimeSeriesPoint[]>();

    if (series.length < 7) {
      log.debug(
        { tenantId, metric, dataPoints: series.length },
        'Insufficient data for anomaly detection'
      );
      continue;
    }

    // Run anomaly detection
    const anomalies = detector.detectZScore(series, metric);
    allAnomalies.push(...anomalies);
  }

  return allAnomalies;
}

/**
 * Run forecasting for a specific tenant and metric (on-demand).
 */
async function runForecasting(
  jobData: AIInsightsJobData,
  log: Logger,
  forecaster: Forecaster
): Promise<{ tenantId: string; metric: string; forecast: ForecastResult }> {
  const tenantId = jobData.tenantId;
  if (!tenantId) {
    throw new Error('tenantId is required for forecasting jobs');
  }

  const metric = jobData.metric ?? 'spend';
  const lookbackDays = jobData.lookbackDays ?? 60;
  const forecastDays = jobData.forecastDays ?? 30;

  log.info(
    { tenantId, metric, lookbackDays, forecastDays },
    'Running forecast for tenant'
  );

  const expression = METRIC_EXPRESSIONS[metric];
  if (!expression) {
    throw new Error(`Unknown metric for forecasting: ${metric}`);
  }

  const now = new Date();
  const dateFrom = formatDate(subDays(now, lookbackDays));
  const dateTo = formatDate(now);

  // Query daily time series for the metric
  const result = await clickhouse.query({
    query: `
      SELECT
        toString(date) AS date,
        ${expression} AS value
      FROM ad_metrics_daily
      WHERE tenant_id = {tenantId:UUID}
        AND date >= {dateFrom:Date}
        AND date <= {dateTo:Date}
      GROUP BY date
      ORDER BY date
    `,
    query_params: { tenantId, dateFrom, dateTo },
    format: 'JSONEachRow',
  });

  const series = await result.json<TimeSeriesPoint[]>();

  if (series.length < 7) {
    throw new Error(
      `Insufficient data for forecasting: need at least 7 days, got ${series.length}`
    );
  }

  // Run Holt-Winters forecast with weekly seasonality
  const forecast = forecaster.holtWinters(series, 7, forecastDays);

  log.info(
    {
      tenantId,
      metric,
      dataPoints: series.length,
      forecastPoints: forecast.forecast.length,
    },
    'Forecast generated successfully'
  );

  return {
    tenantId,
    metric,
    forecast,
  };
}
