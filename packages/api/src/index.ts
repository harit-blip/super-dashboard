import { router } from './trpc';
import { dashboardRouter } from './routers/dashboard.router';
import { attributionRouter } from './routers/attribution.router';
import { creativeRouter } from './routers/creative.router';
import { journeyRouter } from './routers/journey.router';
import { insightsRouter } from './routers/insights.router';
import { budgetRouter } from './routers/budget.router';
import { integrationRouter } from './routers/integration.router';
import { tenantRouter } from './routers/tenant.router';
import { userRouter } from './routers/user.router';

export const appRouter = router({
  dashboard: dashboardRouter,
  attribution: attributionRouter,
  creative: creativeRouter,
  journey: journeyRouter,
  insights: insightsRouter,
  budget: budgetRouter,
  integration: integrationRouter,
  tenant: tenantRouter,
  user: userRouter,
});

export type AppRouter = typeof appRouter;

// Re-export utilities for consumers
export { createContext } from './context';
export type { TRPCContext, Session, CreateContextOptions } from './context';
export {
  publicProcedure,
  protectedProcedure,
  tenantProcedure,
  accountManagerProcedure,
  agencyAdminProcedure,
} from './trpc';
