import { z } from 'zod';
import { router, tenantProcedure } from '../trpc';
import { budgetPlans, budgetAllocations } from '@attribridge/db';
import { eq, and } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

const createBudgetPlanSchema = z.object({
  name: z.string().min(1).max(255),
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
  totalBudget: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Invalid budget format'),
  currency: z.string().length(3).default('USD'),
});

const updateAllocationSchema = z.object({
  allocationId: z.string().uuid(),
  allocatedAmount: z.string().regex(/^\d+(\.\d{1,2})?$/, 'Invalid amount format'),
});

export const budgetRouter = router({
  /**
   * List all budget plans for the current tenant.
   */
  list: tenantProcedure.query(async ({ ctx }) => {
    const plans = await ctx.db
      .select()
      .from(budgetPlans)
      .where(eq(budgetPlans.tenantId, ctx.tenantId))
      .orderBy(budgetPlans.periodStart);

    return plans;
  }),

  /**
   * Create a new budget plan with optional initial allocations.
   */
  create: tenantProcedure
    .input(
      createBudgetPlanSchema.extend({
        allocations: z
          .array(
            z.object({
              platform: z.enum(['meta', 'google_ads', 'tiktok']),
              campaignId: z.string().uuid().optional(),
              allocatedAmount: z
                .string()
                .regex(/^\d+(\.\d{1,2})?$/, 'Invalid amount format'),
            })
          )
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Validate that periodEnd is after periodStart
      if (input.periodEnd <= input.periodStart) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Period end must be after period start.',
        });
      }

      // Create the budget plan
      const [plan] = await ctx.db
        .insert(budgetPlans)
        .values({
          tenantId: ctx.tenantId,
          name: input.name,
          periodStart: input.periodStart,
          periodEnd: input.periodEnd,
          totalBudget: input.totalBudget,
          currency: input.currency,
        })
        .returning();

      // Create initial allocations if provided
      if (input.allocations && input.allocations.length > 0) {
        await ctx.db.insert(budgetAllocations).values(
          input.allocations.map((alloc) => ({
            budgetPlanId: plan.id,
            platform: alloc.platform,
            campaignId: alloc.campaignId ?? null,
            allocatedAmount: alloc.allocatedAmount,
          }))
        );
      }

      return plan;
    }),

  /**
   * Get all budget allocations for a specific budget plan.
   */
  getAllocations: tenantProcedure
    .input(
      z.object({
        budgetPlanId: z.string().uuid(),
      })
    )
    .query(async ({ ctx, input }) => {
      // Verify the budget plan belongs to this tenant
      const plan = await ctx.db.query.budgetPlans.findFirst({
        where: and(
          eq(budgetPlans.id, input.budgetPlanId),
          eq(budgetPlans.tenantId, ctx.tenantId)
        ),
      });

      if (!plan) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Budget plan not found.',
        });
      }

      const allocations = await ctx.db
        .select()
        .from(budgetAllocations)
        .where(eq(budgetAllocations.budgetPlanId, input.budgetPlanId))
        .orderBy(budgetAllocations.platform);

      return {
        plan,
        allocations,
        totalAllocated: allocations.reduce(
          (sum, a) => sum + parseFloat(a.allocatedAmount),
          0
        ),
        totalSpent: allocations.reduce(
          (sum, a) => sum + parseFloat(a.spentAmount),
          0
        ),
      };
    }),

  /**
   * Update the allocated amount for a specific budget allocation.
   */
  updateAllocation: tenantProcedure
    .input(updateAllocationSchema)
    .mutation(async ({ ctx, input }) => {
      // Fetch the allocation and verify it belongs to a plan owned by this tenant
      const allocation = await ctx.db.query.budgetAllocations.findFirst({
        where: eq(budgetAllocations.id, input.allocationId),
      });

      if (!allocation) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Budget allocation not found.',
        });
      }

      // Verify the parent plan belongs to this tenant
      const plan = await ctx.db.query.budgetPlans.findFirst({
        where: and(
          eq(budgetPlans.id, allocation.budgetPlanId),
          eq(budgetPlans.tenantId, ctx.tenantId)
        ),
      });

      if (!plan) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Budget allocation does not belong to your tenant.',
        });
      }

      const [updated] = await ctx.db
        .update(budgetAllocations)
        .set({
          allocatedAmount: input.allocatedAmount,
          updatedAt: new Date(),
        })
        .where(eq(budgetAllocations.id, input.allocationId))
        .returning();

      return updated;
    }),
});
