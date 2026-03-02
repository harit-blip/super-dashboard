import Redis from 'ioredis';
import pino from 'pino';
import type { Worker } from 'bullmq';
import { createQueues } from './queues/index';
import { createMetaSyncWorker } from './processors/meta-sync.processor';
import { createGoogleSyncWorker } from './processors/google-sync.processor';
import { createTikTokSyncWorker } from './processors/tiktok-sync.processor';
import { createAttributionWorker } from './processors/attribution.processor';
import { createAIInsightsWorker } from './processors/ai-insights.processor';
import { createCreativeAnalysisWorker } from './processors/creative-analysis.processor';
import { registerDataSyncSchedulers } from './schedulers/data-sync.scheduler';
import { registerAttributionSchedulers } from './schedulers/attribution.scheduler';
import { registerAnomalySchedulers } from './schedulers/anomaly.scheduler';

// ---------------------------------------------------------------------------
// Logger
// ---------------------------------------------------------------------------

const logger = pino({
  name: 'attribridge-workers',
  level: process.env.LOG_LEVEL ?? 'info',
  transport:
    process.env.NODE_ENV === 'development'
      ? { target: 'pino/file', options: { destination: 1 } }
      : undefined,
});

// ---------------------------------------------------------------------------
// Redis connection
// ---------------------------------------------------------------------------

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';

const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
});

redis.on('connect', () => {
  logger.info({ url: redisUrl.replace(/\/\/.*@/, '//<redacted>@') }, 'Connected to Redis');
});

redis.on('error', (err) => {
  logger.error({ error: err.message }, 'Redis connection error');
});

// BullMQ connection options (shared across all queues and workers)
const connection = {
  host: redis.options.host ?? 'localhost',
  port: redis.options.port ?? 6379,
  password: redis.options.password,
  db: redis.options.db ?? 0,
};

// ---------------------------------------------------------------------------
// Queues
// ---------------------------------------------------------------------------

const queues = createQueues(connection);

logger.info(
  { queues: Object.keys(queues) },
  'All queues registered'
);

// ---------------------------------------------------------------------------
// Workers
// ---------------------------------------------------------------------------

const workers: Worker[] = [];

// Data sync workers
workers.push(createMetaSyncWorker(connection, logger));
workers.push(createGoogleSyncWorker(connection, logger));
workers.push(createTikTokSyncWorker(connection, logger));

// Attribution worker
workers.push(createAttributionWorker(connection, logger));

// AI insights worker
workers.push(createAIInsightsWorker(connection, logger));

// Creative analysis worker
workers.push(createCreativeAnalysisWorker(connection, logger));

logger.info(
  { workerCount: workers.length },
  'All workers registered'
);

// ---------------------------------------------------------------------------
// Schedulers (repeatable jobs)
// ---------------------------------------------------------------------------

async function registerSchedulers(): Promise<void> {
  await registerDataSyncSchedulers(queues, logger);
  await registerAttributionSchedulers(queues, logger);
  await registerAnomalySchedulers(queues, logger);
  logger.info('All schedulers registered');
}

// ---------------------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------------------

let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, 'Received shutdown signal, gracefully stopping workers...');

  // Close all workers (waits for active jobs to complete)
  const workerClosePromises = workers.map(async (worker) => {
    try {
      await worker.close();
      logger.debug({ workerName: worker.name }, 'Worker closed');
    } catch (err) {
      logger.error({ workerName: worker.name, error: err }, 'Error closing worker');
    }
  });

  await Promise.allSettled(workerClosePromises);
  logger.info('All workers closed');

  // Close all queues
  const queueClosePromises = Object.values(queues).map(async (queue) => {
    try {
      await queue.close();
    } catch (err) {
      logger.error({ queueName: queue.name, error: err }, 'Error closing queue');
    }
  });

  await Promise.allSettled(queueClosePromises);
  logger.info('All queues closed');

  // Close Redis connection
  try {
    await redis.quit();
    logger.info('Redis connection closed');
  } catch (err) {
    logger.error({ error: err }, 'Error closing Redis connection');
  }

  logger.info('Shutdown complete');
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle uncaught errors
process.on('uncaughtException', (err) => {
  logger.fatal({ error: err }, 'Uncaught exception');
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ error: reason }, 'Unhandled promise rejection');
  process.exit(1);
});

// ---------------------------------------------------------------------------
// Startup
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  logger.info(
    {
      nodeEnv: process.env.NODE_ENV ?? 'development',
      redisUrl: redisUrl.replace(/\/\/.*@/, '//<redacted>@'),
      workerCount: workers.length,
    },
    'AttriBridge workers service starting...'
  );

  await registerSchedulers();

  logger.info(
    '==========================================\n' +
    '  AttriBridge Workers Service is running  \n' +
    '=========================================='
  );
}

main().catch((err) => {
  logger.fatal({ error: err }, 'Failed to start workers service');
  process.exit(1);
});
