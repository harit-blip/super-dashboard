import { pgTable, uuid, varchar, timestamp, jsonb, integer } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';

export const attributionConfigs = pgTable('attribution_configs', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id')
    .references(() => tenants.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  defaultModel: varchar('default_model', { length: 50 }).default('last_touch').notNull(),
  lookbackWindowDays: integer('lookback_window_days').default(30).notNull(),
  conversionEvents: jsonb('conversion_events').default(['purchase', 'signup', 'lead']).notNull(),
  excludedChannels: jsonb('excluded_channels').default([]).notNull(),
  positionBasedWeights: jsonb('position_based_weights')
    .default({ first: 0.4, middle: 0.2, last: 0.4 })
    .notNull(),
  timeDecayHalfLifeHours: integer('time_decay_half_life_hours').default(168).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
