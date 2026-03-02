"use client";

import { useState, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { ChevronDown, Search, Building2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTenantStore } from "@/stores/tenant-store";

export function TenantSwitcher() {
  const { data: session } = useSession();
  const { currentTenant, tenants, switchTenant } = useTenantStore();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Only visible to agency_admin and account_manager roles
  const userRole = session?.user?.role;
  const canSwitch =
    userRole === "agency_admin" || userRole === "account_manager";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!canSwitch && tenants.length <= 1) {
    return (
      <div className="flex items-center gap-2 px-2 py-1.5">
        <Building2 className="w-4 h-4 text-slate-400" />
        <span className="text-sm text-slate-300 truncate">
          {currentTenant?.name ?? "No tenant"}
        </span>
      </div>
    );
  }

  const filteredTenants = tenants.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg",
          "text-sm text-slate-300 hover:bg-sidebar-accent transition-colors",
          open && "bg-sidebar-accent"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Building2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <span className="truncate">
            {currentTenant?.name ?? "Select tenant"}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-slate-400 flex-shrink-0 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-slate-800 border border-slate-700 rounded-lg shadow-xl overflow-hidden z-50">
          {/* Search */}
          <div className="p-2 border-b border-slate-700">
            <div className="flex items-center gap-2 px-2 py-1.5 bg-slate-900 rounded-md">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search tenants..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 outline-none"
                autoFocus
              />
            </div>
          </div>

          {/* Tenant list */}
          <div className="max-h-60 overflow-y-auto scrollbar-thin py-1">
            {filteredTenants.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">
                No tenants found
              </p>
            ) : (
              filteredTenants.map((tenant) => (
                <button
                  key={tenant.id}
                  onClick={() => {
                    switchTenant(tenant.id);
                    setOpen(false);
                    setSearch("");
                  }}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 px-3 py-2 text-sm transition-colors",
                    tenant.id === currentTenant?.id
                      ? "text-brand-400 bg-brand-600/10"
                      : "text-slate-300 hover:bg-slate-700"
                  )}
                >
                  <span className="truncate">{tenant.name}</span>
                  {tenant.id === currentTenant?.id && (
                    <Check className="w-3.5 h-3.5 flex-shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
