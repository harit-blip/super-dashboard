import type { Logger } from 'pino';
import type Redis from 'ioredis';
import { clickhouse } from '@attribridge/clickhouse';

/**
 * Represents a pixel event stored in the Redis buffer.
 * Events are written by the pixel ingestion API and consumed
 * by this service for batch insertion into ClickHouse.
 */
export interface PixelEvent {
  tenant_id: string;
  visitor_id: string;
  event_id: string;
  event_type: string;
  event_timestamp: string;
  page_url: string;
  referrer_url: string | null;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  platform: string | null;
  campaign_id: string | null;
  ad_set_id: string | null;
  ad_id: string | null;
  creative_id: string | null;
  ip_address: string | null;
  user_agent: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  properties: Record<string, unknown>;
}

/**
 * The Redis key used to buffer incoming pixel events.
 * The pixel ingestion API pushes events via RPUSH;
 * this service consumes them via LPOP.
 */
const PIXEL_BUFFER_KEY = 'attribridge:pixel:events';

/**
 * Maximum number of events to flush per batch.
 * Balances memory usage with ClickHouse insert efficiency.
 */
const BATCH_SIZE = 1000;

/**
 * Service responsible for consuming pixel events from the Redis buffer
 * and batch-inserting them into ClickHouse for analytics processing.
 *
 * The pixel ingestion API (high-throughput endpoint) pushes raw events
 * into a Redis list. This service periodically drains that list in
 * configurable batches, parsing and validating each event before
 * writing it to ClickHouse.
 */
export class PixelIngestService {
  private readonly logger: Logger;
  private readonly redis: Redis;

  constructor(redis: Redis, logger: Logger) {
    this.redis = redis;
    this.logger = logger.child({ service: 'PixelIngestService' });
  }

  /**
   * Flush the pixel event buffer from Redis into ClickHouse.
   *
   * Reads up to BATCH_SIZE events from the Redis list using LPOP,
   * parses each JSON payload, and batch-inserts valid events into
   * the ClickHouse `events` table.
   *
   * Events that fail JSON parsing are logged and discarded (they
   * cannot be retried as they are malformed).
   *
   * @returns The number of events successfully flushed.
   */
  async flushBuffer(): Promise<number> {
    const startTime = Date.now();

    // Use LPOP to atomically consume events from the buffer.
    // We pop individually rather than using LRANGE + LTRIM to avoid
    // race conditions with concurrent producers.
    const rawEvents: string[] = [];

    for (let i = 0; i < BATCH_SIZE; i++) {
      const event = await this.redis.lpop(PIXEL_BUFFER_KEY);
      if (event === null) {
        break; // Buffer is empty
      }
      rawEvents.push(event);
    }

    if (rawEvents.length === 0) {
      this.logger.debug('No events in pixel buffer to flush');
      return 0;
    }

    this.logger.info(
      { rawCount: rawEvents.length },
      'Read events from pixel buffer'
    );

    // Parse and validate events
    const events: PixelEvent[] = [];
    let parseErrors = 0;

    for (const raw of rawEvents) {
      try {
        const parsed = JSON.parse(raw) as PixelEvent;
        // Basic validation: ensure required fields are present
        if (!parsed.tenant_id || !parsed.visitor_id || !parsed.event_id) {
          this.logger.warn(
            { event: raw.slice(0, 200) },
            'Skipping event with missing required fields'
          );
          parseErrors++;
          continue;
        }
        events.push(parsed);
      } catch (err) {
        this.logger.warn(
          { error: err, raw: raw.slice(0, 200) },
          'Failed to parse pixel event JSON'
        );
        parseErrors++;
      }
    }

    if (events.length === 0) {
      this.logger.warn(
        { parseErrors },
        'All events in batch failed parsing, nothing to insert'
      );
      return 0;
    }

    // Batch insert into ClickHouse events table
    try {
      await clickhouse.insert({
        table: 'events',
        values: events.map((e) => ({
          tenant_id: e.tenant_id,
          visitor_id: e.visitor_id,
          event_id: e.event_id,
          event_type: e.event_type,
          event_timestamp: e.event_timestamp,
          page_url: e.page_url,
          referrer_url: e.referrer_url ?? '',
          source: e.source ?? '',
          medium: e.medium ?? '',
          campaign: e.campaign ?? '',
          platform: e.platform ?? '',
          campaign_id: e.campaign_id ?? '',
          ad_set_id: e.ad_set_id ?? '',
          ad_id: e.ad_id ?? '',
          creative_id: e.creative_id ?? '',
          ip_address: e.ip_address ?? '',
          user_agent: e.user_agent ?? '',
          country: e.country ?? '',
          region: e.region ?? '',
          city: e.city ?? '',
          device_type: e.device_type ?? '',
          browser: e.browser ?? '',
          os: e.os ?? '',
          properties: JSON.stringify(e.properties ?? {}),
        })),
        format: 'JSONEachRow',
      });

      const durationMs = Date.now() - startTime;
      this.logger.info(
        {
          inserted: events.length,
          parseErrors,
          durationMs,
        },
        'Successfully flushed pixel events to ClickHouse'
      );

      return events.length;
    } catch (err) {
      this.logger.error(
        { error: err, eventCount: events.length },
        'Failed to insert pixel events into ClickHouse'
      );
      throw err;
    }
  }

  /**
   * Get the current size of the pixel event buffer in Redis.
   * Useful for monitoring and alerting.
   *
   * @returns The number of events waiting in the buffer.
   */
  async getBufferSize(): Promise<number> {
    return this.redis.llen(PIXEL_BUFFER_KEY);
  }
}
