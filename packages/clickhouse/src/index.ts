import { createClient } from '@clickhouse/client';

export const clickhouse = createClient({
  url: process.env.CLICKHOUSE_URL ?? 'http://localhost:8123',
  database: process.env.CLICKHOUSE_DATABASE ?? 'attribridge',
});

export type ClickHouseClient = typeof clickhouse;

export * from './queries/dashboard.queries';
export * from './queries/attribution.queries';
export * from './queries/creative.queries';
export * from './queries/journey.queries';
