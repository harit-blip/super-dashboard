import type { Logger } from 'pino';
import type { Queues } from '../queues/index';

/**
 * Registers repeatable jobs for anomaly detection.
 *
 * Schedule overview:
 * - Anomaly detection: daily at 6:00 AM UTC
 *   Analyzes the last 60 days of metrics across all monitored KPIs
 *   (spend, impressions, clicks, conversions, revenue, CTR, CPC, ROAS)
 *   using the modified Z-score method to detect statistically significant
 *   deviations.
 *
 * The 6:00 AM UTC schedule ensures that the previous day's data has been
 * fully synced (data sync runs every 15 minutes) before anomaly detection
 * runs.
 */
export async function registerAnomalySchedulers(
  queues: Queues,
  logger: Logger
): Promise<void> {
  const log = logger.child({ scheduler: 'anomaly' });

  // -----------------------------------------------------------------------
  // Anomaly detection: daily at 6:00 AM UTC
  // Analyzes last 60 days of metrics for all active tenants
  // -----------------------------------------------------------------------

  await queues.aiInsightsQueue.upsertJobScheduler(
    'anomaly-detection-daily',
    { pattern: '0 6 * * *' },
    {
      name: 'anomaly-detection-daily',
      data: {
        type: 'anomaly_detection' as const,
        lookbackDays: 60,
      },
    }
  );
  log.info('Registered anomaly detection (daily at 6:00 AM UTC)');

  log.info('All anomaly schedulers registered successfully');
}
