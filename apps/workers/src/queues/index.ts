import { Queue } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';

/**
 * Queue names used across the workers package.
 * These constants ensure consistency between queue producers and consumers.
 */
export const QUEUE_NAMES = {
  SYNC_META: 'sync-meta',
  SYNC_GOOGLE: 'sync-google',
  SYNC_TIKTOK: 'sync-tiktok',
  ATTRIBUTION: 'attribution',
  AI_INSIGHTS: 'ai-insights',
  PIXEL_FLUSH: 'pixel-flush',
  CREATIVE_ANALYSIS: 'creative-analysis',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

/**
 * Default job options applied to all queues.
 */
const defaultJobOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 5000,
  },
  removeOnComplete: {
    age: 24 * 3600, // Keep completed jobs for 24 hours
    count: 1000,
  },
  removeOnFail: {
    age: 7 * 24 * 3600, // Keep failed jobs for 7 days
  },
};

/**
 * Creates all application queues with the given Redis connection.
 * Each queue is configured with sensible defaults for retry and cleanup.
 */
export function createQueues(connection: ConnectionOptions) {
  const syncMetaQueue = new Queue(QUEUE_NAMES.SYNC_META, {
    connection,
    defaultJobOptions,
  });

  const syncGoogleQueue = new Queue(QUEUE_NAMES.SYNC_GOOGLE, {
    connection,
    defaultJobOptions,
  });

  const syncTiktokQueue = new Queue(QUEUE_NAMES.SYNC_TIKTOK, {
    connection,
    defaultJobOptions,
  });

  const attributionQueue = new Queue(QUEUE_NAMES.ATTRIBUTION, {
    connection,
    defaultJobOptions: {
      ...defaultJobOptions,
      attempts: 2,
    },
  });

  const aiInsightsQueue = new Queue(QUEUE_NAMES.AI_INSIGHTS, {
    connection,
    defaultJobOptions: {
      ...defaultJobOptions,
      attempts: 2,
    },
  });

  const pixelFlushQueue = new Queue(QUEUE_NAMES.PIXEL_FLUSH, {
    connection,
    defaultJobOptions: {
      ...defaultJobOptions,
      attempts: 5,
      backoff: {
        type: 'exponential' as const,
        delay: 2000,
      },
    },
  });

  const creativeAnalysisQueue = new Queue(QUEUE_NAMES.CREATIVE_ANALYSIS, {
    connection,
    defaultJobOptions,
  });

  return {
    syncMetaQueue,
    syncGoogleQueue,
    syncTiktokQueue,
    attributionQueue,
    aiInsightsQueue,
    pixelFlushQueue,
    creativeAnalysisQueue,
  };
}

export type Queues = ReturnType<typeof createQueues>;
