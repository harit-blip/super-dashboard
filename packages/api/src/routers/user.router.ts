import { z } from 'zod';
import {
  router,
  protectedProcedure,
  tenantProcedure,
  accountManagerProcedure,
} from '../trpc';
import {
  inviteMemberSchema,
  updateMemberRoleSchema,
} from '@attribridge/shared';
import {
  users,
  tenantMemberships,
  roles,
} from '@attribridge/db';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

export const userRouter = router({
  /**
   * Get the currently authenticated user's profile and their tenant memberships.
   */
  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.db.query.users.findFirst({
      where: eq(users.id, ctx.userId),
    });

    if (!user) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'User not found.',
      });
    }

    // Fetch all tenant memberships for this user
    const memberships = await ctx.db
      .select({
        membershipId: tenantMemberships.id,
        tenantId: tenantMemberships.tenantId,
        roleId: tenantMemberships.roleId,
        isDefault: tenantMemberships.isDefault,
        joinedAt: tenantMemberships.joinedAt,
      })
      .from(tenantMemberships)
      .where(eq(tenantMemberships.userId, ctx.userId));

    // Determine the active tenant from Redis or default membership
    const activeTenantId = await ctx.redis.get(
      `user:${ctx.userId}:active_tenant`
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      },
      memberships,
      activeTenantId:
        activeTenantId ??
        memberships.find((m) => m.isDefault)?.tenantId ??
        memberships[0]?.tenantId ??
        null,
    };
  }),

  /**
   * List all team members (users) for the current tenant.
   */
  listTeam: tenantProcedure.query(async ({ ctx }) => {
    const members = await ctx.db
      .select({
        membershipId: tenantMemberships.id,
        userId: tenantMemberships.userId,
        roleId: tenantMemberships.roleId,
        isDefault: tenantMemberships.isDefault,
        joinedAt: tenantMemberships.joinedAt,
        userName: users.name,
        userEmail: users.email,
        userAvatarUrl: users.avatarUrl,
        userLastLoginAt: users.lastLoginAt,
        roleName: roles.name,
      })
      .from(tenantMemberships)
      .innerJoin(users, eq(users.id, tenantMemberships.userId))
      .innerJoin(roles, eq(roles.id, tenantMemberships.roleId))
      .where(eq(tenantMemberships.tenantId, ctx.tenantId))
      .orderBy(users.name);

    return members;
  }),

  /**
   * Invite a new member to the current tenant.
   * Requires account_manager or agency_admin role.
   */
  inviteMember: accountManagerProcedure
    .input(inviteMemberSchema)
    .mutation(async ({ ctx, input }) => {
      // Check if the user exists
      let user = await ctx.db.query.users.findFirst({
        where: eq(users.email, input.email),
      });

      if (!user) {
        // TODO: Send an invitation email and create a pending user record.
        // For now, we throw an error if the user doesn't exist in the system yet.
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `No user found with email "${input.email}". They must sign up first.`,
        });
      }

      // Check if the user is already a member of this tenant
      const existingMembership =
        await ctx.db.query.tenantMemberships.findFirst({
          where: and(
            eq(tenantMemberships.tenantId, ctx.tenantId),
            eq(tenantMemberships.userId, user.id)
          ),
        });

      if (existingMembership) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `User "${input.email}" is already a member of this tenant.`,
        });
      }

      // Verify the role exists
      const role = await ctx.db.query.roles.findFirst({
        where: eq(roles.id, input.roleId),
      });

      if (!role) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid role ID.',
        });
      }

      // Prevent non-agency-admins from assigning agency_admin role
      if (
        role.name === 'agency_admin' &&
        ctx.session.role !== 'agency_admin'
      ) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only agency admins can assign the agency_admin role.',
        });
      }

      const [membership] = await ctx.db
        .insert(tenantMemberships)
        .values({
          tenantId: ctx.tenantId,
          userId: user.id,
          roleId: input.roleId,
          invitedBy: ctx.userId,
          isDefault: false,
        })
        .returning();

      return {
        membership,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
        role: {
          id: role.id,
          name: role.name,
        },
      };
    }),

  /**
   * Update a team member's role within the current tenant.
   * Requires account_manager or agency_admin role.
   */
  updateMemberRole: accountManagerProcedure
    .input(updateMemberRoleSchema)
    .mutation(async ({ ctx, input }) => {
      // Find the membership
      const membership = await ctx.db.query.tenantMemberships.findFirst({
        where: and(
          eq(tenantMemberships.id, input.membershipId),
          eq(tenantMemberships.tenantId, ctx.tenantId)
        ),
      });

      if (!membership) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Team member not found in this tenant.',
        });
      }

      // Prevent users from changing their own role
      if (membership.userId === ctx.userId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You cannot change your own role.',
        });
      }

      // Verify the new role exists
      const newRole = await ctx.db.query.roles.findFirst({
        where: eq(roles.id, input.roleId),
      });

      if (!newRole) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid role ID.',
        });
      }

      // Prevent non-agency-admins from assigning agency_admin role
      if (
        newRole.name === 'agency_admin' &&
        ctx.session.role !== 'agency_admin'
      ) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only agency admins can assign the agency_admin role.',
        });
      }

      const [updated] = await ctx.db
        .update(tenantMemberships)
        .set({ roleId: input.roleId })
        .where(eq(tenantMemberships.id, input.membershipId))
        .returning();

      return updated;
    }),

  /**
   * Remove a member from the current tenant.
   * Requires account_manager or agency_admin role.
   */
  removeMember: accountManagerProcedure
    .input(
      z.object({
        membershipId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const membership = await ctx.db.query.tenantMemberships.findFirst({
        where: and(
          eq(tenantMemberships.id, input.membershipId),
          eq(tenantMemberships.tenantId, ctx.tenantId)
        ),
      });

      if (!membership) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Team member not found in this tenant.',
        });
      }

      // Prevent removing yourself
      if (membership.userId === ctx.userId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You cannot remove yourself from the tenant.',
        });
      }

      // Check if the user being removed is an agency_admin - only agency_admins can remove other agency_admins
      const memberRole = await ctx.db.query.roles.findFirst({
        where: eq(roles.id, membership.roleId),
      });

      if (
        memberRole?.name === 'agency_admin' &&
        ctx.session.role !== 'agency_admin'
      ) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only agency admins can remove other agency admins.',
        });
      }

      await ctx.db
        .delete(tenantMemberships)
        .where(eq(tenantMemberships.id, input.membershipId));

      return { success: true, removedMembershipId: input.membershipId };
    }),
});
