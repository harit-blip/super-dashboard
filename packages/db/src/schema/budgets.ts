import { pgTable, uuid, varchar, timestamp, numeric } from 'drizzle-orm/pg-core';
import { tenants } from './tenants';
import { campaigns } from './campaigns';

export const budgetPlans = pgTable('budget_plans', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id')
    .references(() => tenants.id, { onDelete: 'cascade' })
    .notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  periodStart: timestamp('period_start').notNull(),
  periodEnd: timestamp('period_end').notNull(),
  totalBudget: numeric('total_budget', { precision: 14, scale: 2 }).notNull(),
  currency: varchar('currency', { length: 3 }).default('USD').notNull(),
  status: varchar('status', { length: 20 }).default('active').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const budgetAllocations = pgTable('budget_allocations', {
  id: uuid('id').defaultRandom().primaryKey(),
  budgetPlanId: uuid('budget_plan_id')
    .references(() => budgetPlans.id, { onDelete: 'cascade' })
    .notNull(),
  platform: varchar('platform', { length: 50 }).notNull(),
  campaignId: uuid('campaign_id').references(() => campaigns.id),
  allocatedAmount: numeric('allocated_amount', { precision: 12, scale: 2 }).notNull(),
  spentAmount: numeric('spent_amount', { precision: 12, scale: 2 }).default('0').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
