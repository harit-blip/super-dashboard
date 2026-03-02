import { z } from 'zod';

export const createTenantSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  domain: z.string().url().optional(),
  timezone: z.string().default('UTC'),
  currency: z.string().length(3).default('USD'),
});

export const updateTenantSchema = createTenantSchema.partial().extend({
  id: z.string().uuid(),
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  logoUrl: string | null;
  timezone: string;
  currency: string;
  settings: Record<string, unknown>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
