import type { Database } from '@attribridge/db';
import type { ClickHouseClient } from '@attribridge/clickhouse';
import type { Redis } from 'ioredis';
import type { RoleName } from '@attribridge/shared';

export interface Session {
  userId: string;
  email: string;
  name: string;
  activeTenantId: string | null;
  role: RoleName | null;
  permissions: string[];
}

export interface TRPCContext {
  session: Session | null;
  tenantId: string | null;
  userId: string | null;
  db: Database;
  clickhouse: ClickHouseClient;
  redis: Redis;
}

export type CreateContextOptions = {
  session: Session | null;
  db: Database;
  clickhouse: ClickHouseClient;
  redis: Redis;
};

export function createContext(opts: CreateContextOptions): TRPCContext {
  return {
    session: opts.session,
    tenantId: opts.session?.activeTenantId ?? null,
    userId: opts.session?.userId ?? null,
    db: opts.db,
    clickhouse: opts.clickhouse,
    redis: opts.redis,
  };
}
