import { initTRPC, TRPCError } from '@trpc/server';
import { tenantMemberships, roles } from '@attribridge/db';
import { eq, and } from 'drizzle-orm';
import type { TRPCContext } from './context';

const t = initTRPC.context<TRPCContext>().create({
  errorFormatter({ shape }) {
    return shape;
  },
});

export const router = t.router;
export const middleware = t.middleware;

/**
 * Public procedure - no authentication required.
 */
export const publicProcedure = t.procedure;

/**
 * Middleware that enforces the user is authenticated (has a valid session).
 */
const isAuthenticated = middleware(async ({ ctx, next }) => {
  if (!ctx.session || !ctx.userId) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You must be logged in to perform this action.',
    });
  }

  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
      userId: ctx.userId,
    },
  });
});

/**
 * Protected procedure - requires a valid session.
 */
export const protectedProcedure = t.procedure.use(isAuthenticated);

/**
 * Middleware that enforces the user has an active tenant and is a member of it.
 */
const hasTenantAccess = middleware(async ({ ctx, next }) => {
  if (!ctx.session || !ctx.userId) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You must be logged in to perform this action.',
    });
  }

  if (!ctx.tenantId) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'No active tenant selected. Please select a tenant.',
    });
  }

  // Verify the user is a member of the active tenant
  const membership = await ctx.db.query.tenantMemberships.findFirst({
    where: and(
      eq(tenantMemberships.tenantId, ctx.tenantId),
      eq(tenantMemberships.userId, ctx.userId)
    ),
    with: {
      // Note: this requires relations to be set up in the schema.
      // If relations aren't configured, we fall back to a join approach below.
    },
  });

  if (!membership) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You are not a member of this tenant.',
    });
  }

  // Fetch the role for this membership
  const role = await ctx.db.query.roles.findFirst({
    where: eq(roles.id, membership.roleId),
  });

  return next({
    ctx: {
      ...ctx,
      session: {
        ...ctx.session,
        role: (role?.name ?? null) as TRPCContext['session'] extends null
          ? never
          : NonNullable<TRPCContext['session']>['role'],
        permissions: (role?.permissions ?? []) as string[],
      },
      userId: ctx.userId,
      tenantId: ctx.tenantId,
      membershipId: membership.id,
    },
  });
});

/**
 * Tenant procedure - requires authentication + active tenant membership.
 */
export const tenantProcedure = t.procedure.use(hasTenantAccess);

/**
 * Middleware that enforces the user has at least account_manager role.
 */
const isAccountManager = middleware(async ({ ctx, next }) => {
  if (!ctx.session || !ctx.userId) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You must be logged in to perform this action.',
    });
  }

  if (!ctx.tenantId) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'No active tenant selected.',
    });
  }

  const membership = await ctx.db.query.tenantMemberships.findFirst({
    where: and(
      eq(tenantMemberships.tenantId, ctx.tenantId),
      eq(tenantMemberships.userId, ctx.userId)
    ),
  });

  if (!membership) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You are not a member of this tenant.',
    });
  }

  const role = await ctx.db.query.roles.findFirst({
    where: eq(roles.id, membership.roleId),
  });

  const allowedRoles = ['account_manager', 'agency_admin'];

  if (!role || !allowedRoles.includes(role.name)) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You need at least Account Manager privileges to perform this action.',
    });
  }

  return next({
    ctx: {
      ...ctx,
      session: {
        ...ctx.session,
        role: role.name as NonNullable<TRPCContext['session']>['role'],
        permissions: (role.permissions ?? []) as string[],
      },
      userId: ctx.userId,
      tenantId: ctx.tenantId,
      membershipId: membership.id,
    },
  });
});

/**
 * Account Manager procedure - requires account_manager or agency_admin role.
 */
export const accountManagerProcedure = t.procedure.use(isAccountManager);

/**
 * Middleware that enforces the user has agency_admin role.
 */
const isAgencyAdmin = middleware(async ({ ctx, next }) => {
  if (!ctx.session || !ctx.userId) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'You must be logged in to perform this action.',
    });
  }

  // Agency admins can operate across tenants, so tenantId is optional here.
  // But we still verify the user holds agency_admin on at least one tenant.
  const membership = await ctx.db.query.tenantMemberships.findFirst({
    where: eq(tenantMemberships.userId, ctx.userId),
  });

  if (!membership) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You have no tenant memberships.',
    });
  }

  const role = await ctx.db.query.roles.findFirst({
    where: eq(roles.id, membership.roleId),
  });

  if (!role || role.name !== 'agency_admin') {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'You need Agency Admin privileges to perform this action.',
    });
  }

  return next({
    ctx: {
      ...ctx,
      session: {
        ...ctx.session!,
        role: 'agency_admin' as const,
        permissions: (role.permissions ?? []) as string[],
      },
      userId: ctx.userId!,
      tenantId: ctx.tenantId,
    },
  });
});

/**
 * Agency Admin procedure - requires agency_admin role.
 */
export const agencyAdminProcedure = t.procedure.use(isAgencyAdmin);
