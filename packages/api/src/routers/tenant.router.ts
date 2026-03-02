import { z } from 'zod';
import { router, agencyAdminProcedure, tenantProcedure, protectedProcedure } from '../trpc';
import {
  createTenantSchema,
  updateTenantSchema,
} from '@attribridge/shared';
import { tenants, tenantMemberships } from '@attribridge/db';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export const tenantRouter = router({
  /**
   * List all tenants. Restricted to agency admins.
   */
  list: agencyAdminProcedure.query(async ({ ctx }) => {
    const allTenants = await ctx.db
      .select()
      .from(tenants)
      .orderBy(tenants.name);

    return allTenants;
  }),

  /**
   * Create a new tenant. Restricted to agency admins.
   */
  create: agencyAdminProcedure
    .input(createTenantSchema)
    .mutation(async ({ ctx, input }) => {
      // Check for slug uniqueness
      const existing = await ctx.db.query.tenants.findFirst({
        where: eq(tenants.slug, input.slug),
      });

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `A tenant with slug "${input.slug}" already exists.`,
        });
      }

      const [tenant] = await ctx.db
        .insert(tenants)
        .values({
          name: input.name,
          slug: input.slug,
          domain: input.domain ?? null,
          timezone: input.timezone,
          currency: input.currency,
        })
        .returning();

      // Automatically add the creating admin as a member of the new tenant
      const { roles } = await import('@attribridge/db');
      const agencyAdminRole = await ctx.db.query.roles.findFirst({
        where: eq(roles.name, 'agency_admin'),
      });

      if (agencyAdminRole) {
        await ctx.db.insert(tenantMemberships).values({
          tenantId: tenant.id,
          userId: ctx.userId,
          roleId: agencyAdminRole.id,
          isDefault: false,
          invitedBy: ctx.userId,
        });
      }

      return tenant;
    }),

  /**
   * Update an existing tenant. Restricted to agency admins.
   */
  update: agencyAdminProcedure
    .input(updateTenantSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.tenants.findFirst({
        where: eq(tenants.id, input.id),
      });

      if (!existing) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Tenant not found.',
        });
      }

      // If slug is being updated, check uniqueness
      if (input.slug && input.slug !== existing.slug) {
        const slugExists = await ctx.db.query.tenants.findFirst({
          where: eq(tenants.slug, input.slug),
        });

        if (slugExists) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `A tenant with slug "${input.slug}" already exists.`,
          });
        }
      }

      const { id, ...updateData } = input;

      const [updated] = await ctx.db
        .update(tenants)
        .set({
          ...updateData,
          updatedAt: new Date(),
        })
        .where(eq(tenants.id, id))
        .returning();

      return updated;
    }),

  /**
   * Get the currently active tenant's details.
   */
  getCurrent: tenantProcedure.query(async ({ ctx }) => {
    const tenant = await ctx.db.query.tenants.findFirst({
      where: eq(tenants.id, ctx.tenantId),
    });

    if (!tenant) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Current tenant not found.',
      });
    }

    return tenant;
  }),

  /**
   * Switch the user's active tenant. Verifies membership before switching.
   */
  switchTenant: protectedProcedure
    .input(
      z.object({
        tenantId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Verify the user has a membership in the target tenant
      const membership = await ctx.db.query.tenantMemberships.findFirst({
        where: and(
          eq(tenantMemberships.tenantId, input.tenantId),
          eq(tenantMemberships.userId, ctx.userId)
        ),
      });

      if (!membership) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are not a member of this tenant.',
        });
      }

      // Verify the tenant is active
      const tenant = await ctx.db.query.tenants.findFirst({
        where: eq(tenants.id, input.tenantId),
      });

      if (!tenant || !tenant.isActive) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Tenant is inactive or does not exist.',
        });
      }

      // Update the session's active tenant.
      // In practice, this would update the session store (e.g., JWT claims or session cookie).
      // Here we store the preference in Redis for the session layer to pick up.
      await ctx.redis.set(
        `user:${ctx.userId}:active_tenant`,
        input.tenantId,
        'EX',
        86400 * 30 // 30 days
      );

      return {
        tenantId: tenant.id,
        tenantName: tenant.name,
        tenantSlug: tenant.slug,
      };
    }),
});
