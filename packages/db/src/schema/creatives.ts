import { pgTable, uuid, varchar, timestamp, text, jsonb } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';

export const creatives = pgTable('creatives', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id')
    .references(() => tenants.id, { onDelete: 'cascade' })
    .notNull(),
  platform: varchar('platform', { length: 50 }).notNull(),
  externalId: varchar('external_id', { length: 255 }),
  type: varchar('type', { length: 20 }).notNull(),
  title: varchar('title', { length: 500 }),
  body: text('body'),
  thumbnailUrl: varchar('thumbnail_url', { length: 500 }),
  mediaUrl: varchar('media_url', { length: 500 }),
  ctaType: varchar('cta_type', { length: 50 }),
  metadata: jsonb('metadata').default({}).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
