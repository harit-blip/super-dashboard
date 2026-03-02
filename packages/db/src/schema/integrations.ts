import { pgTable, uuid, varchar, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';

export const integrations = pgTable('integrations', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id')
    .references(() => tenants.id, { onDelete: 'cascade' })
    .notNull(),
  platform: varchar('platform', { length: 50 }).notNull(),
  accountId: varchar('account_id', { length: 255 }),
  accountName: varchar('account_name', { length: 255 }),
  accessToken: varchar('access_token', { length: 2000 }),
  refreshToken: varchar('refresh_token', { length: 2000 }),
  tokenExpiresAt: timestamp('token_expires_at'),
  scopes: jsonb('scopes').default([]).notNull(),
  status: varchar('status', { length: 20 }).default('active').notNull(),
  lastSyncAt: timestamp('last_sync_at'),
  syncError: varchar('sync_error', { length: 1000 }),
  metadata: jsonb('metadata').default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
