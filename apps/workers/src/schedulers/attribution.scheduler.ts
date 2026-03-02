import type { Logger } from 'pino';
import type { Queues } from '../queues/index';

/**
 * Registers repeatable jobs for attribution computation.
 *
 * Schedule overview:
 * - Attribution computation: every 1 hour
 *   Processes conversions from the last hour, reconstructs visitor journeys,
 *   and runs configured attribution models.
 *
 * The hourly cadence ensures attribution results are reasonably fresh
 * without overloading ClickHouse with frequent queries against the events
 * and conversions tables.
 */
export async function registerAttributionSchedulers(
  queues: Queues,
  logger: Logger
): Promise<void> {
  const log = logger.child({ scheduler: 'attribution' });

  // -----------------------------------------------------------------------
  // Attribution computation: every 1 hour
  // Processes conversions from the last hour and computes attribution
  // -----------------------------------------------------------------------

  await queues.attributionQueue.upsertJobScheduler(
    'attribution-hourly',
    { every: 60 * 60 * 1000 },
    {
      name: 'attribution-hourly',
      data: {
        windowHours: 1,
      },
    }
  );
  log.info('Registered attribution computation (every 1 hour)');

  log.info('All attribution schedulers registered successfully');
}
