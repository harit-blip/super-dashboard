import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as tenants from './schema/tenants';
import * as users from './schema/users';
import * as roles from './schema/roles';
import * as integrations from './schema/integrations';
import * as campaigns from './schema/campaigns';
import * as creatives from './schema/creatives';
import * as budgets from './schema/budgets';
import * as attributionConfigs from './schema/attribution-configs';

export const schema = {
  ...tenants,
  ...users,
  ...roles,
  ...integrations,
  ...campaigns,
  ...creatives,
  ...budgets,
  ...attributionConfigs,
};

const connectionString = process.env.DATABASE_URL!;

const client = postgres(connectionString);
export const db = drizzle(client, { schema });

export type Database = typeof db;

// Re-export all schemas
export * from './schema/tenants';
export * from './schema/users';
export * from './schema/roles';
export * from './schema/integrations';
export * from './schema/campaigns';
export * from './schema/creatives';
export * from './schema/budgets';
export * from './schema/attribution-configs';
