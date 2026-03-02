import { useTenantStore } from "@/stores/tenant-store";

export function useTenant() {
  const currentTenant = useTenantStore((state) => state.currentTenant);
  const tenants = useTenantStore((state) => state.tenants);
  const loading = useTenantStore((state) => state.loading);
  const switchTenant = useTenantStore((state) => state.switchTenant);

  return {
    tenant: currentTenant,
    tenants,
    loading,
    switchTenant,
    tenantId: currentTenant?.id ?? null,
    currency: currentTenant?.currency ?? "USD",
    timezone: currentTenant?.timezone ?? "UTC",
  };
}
