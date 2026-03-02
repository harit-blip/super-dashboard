import { create } from "zustand";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  timezone: string;
  currency: string;
  plan: string;
}

interface TenantState {
  currentTenant: Tenant | null;
  tenants: Tenant[];
  loading: boolean;
  setCurrentTenant: (tenant: Tenant) => void;
  setTenants: (tenants: Tenant[]) => void;
  switchTenant: (tenantId: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useTenantStore = create<TenantState>()((set, get) => ({
  currentTenant: null,
  tenants: [],
  loading: true,

  setCurrentTenant: (tenant: Tenant) => set({ currentTenant: tenant }),

  setTenants: (tenants: Tenant[]) => {
    set({ tenants, loading: false });
    // Auto-select first tenant if none selected
    if (!get().currentTenant && tenants.length > 0) {
      set({ currentTenant: tenants[0] });
    }
  },

  switchTenant: (tenantId: string) => {
    const tenant = get().tenants.find((t) => t.id === tenantId);
    if (tenant) {
      set({ currentTenant: tenant });
    }
  },

  setLoading: (loading: boolean) => set({ loading }),
}));
