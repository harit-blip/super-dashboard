import { pgTable, uuid, varchar, timestamp, jsonb, numeric, unique } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { integrations } from './integrations';
import { creatives } from './creatives';

export const campaigns = pgTable(
  'campaigns',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .references(() => tenants.id, { onDelete: 'cascade' })
      .notNull(),
    integrationId: uuid('integration_id')
      .references(() => integrations.id, { onDelete: 'cascade' })
      .notNull(),
    platform: varchar('platform', { length: 50 }).notNull(),
    externalId: varchar('external_id', { length: 255 }).notNull(),
    name: varchar('name', { length: 500 }).notNull(),
    status: varchar('status', { length: 50 }),
    objective: varchar('objective', { length: 100 }),
    dailyBudget: numeric('daily_budget', { precision: 12, scale: 2 }),
    lifetimeBudget: numeric('lifetime_budget', { precision: 12, scale: 2 }),
    currency: varchar('currency', { length: 3 }),
    startDate: timestamp('start_date'),
    endDate: timestamp('end_date'),
    metadata: jsonb('metadata').default({}).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    uniqueExternal: unique().on(table.tenantId, table.platform, table.externalId),
  })
);

export const adSets = pgTable('ad_sets', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id')
    .references(() => tenants.id, { onDelete: 'cascade' })
    .notNull(),
  campaignId: uuid('campaign_id')
    .references(() => campaigns.id, { onDelete: 'cascade' })
    .notNull(),
  platform: varchar('platform', { length: 50 }).notNull(),
  externalId: varchar('external_id', { length: 255 }).notNull(),
  name: varchar('name', { length: 500 }).notNull(),
  status: varchar('status', { length: 50 }),
  targeting: jsonb('targeting').default({}).notNull(),
  dailyBudget: numeric('daily_budget', { precision: 12, scale: 2 }),
  metadata: jsonb('metadata').default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const ads = pgTable('ads', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id')
    .references(() => tenants.id, { onDelete: 'cascade' })
    .notNull(),
  adSetId: uuid('ad_set_id')
    .references(() => adSets.id, { onDelete: 'cascade' })
    .notNull(),
  campaignId: uuid('campaign_id')
    .references(() => campaigns.id, { onDelete: 'cascade' })
    .notNull(),
  platform: varchar('platform', { length: 50 }).notNull(),
  externalId: varchar('external_id', { length: 255 }).notNull(),
  name: varchar('name', { length: 500 }).notNull(),
  status: varchar('status', { length: 50 }),
  creativeId: uuid('creative_id').references(() => creatives.id),
  metadata: jsonb('metadata').default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
