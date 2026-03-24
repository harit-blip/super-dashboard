"use client";

import { usePathname } from "next/navigation";
import { Search, Bell, Plus } from "lucide-react";
import { useState } from "react";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/leads": "Leads",
  "/opportunities": "Opportunities",
  "/act-now": "Act Now",
  "/tasks": "Tasks",
  "/reports": "Reports",
  "/automations": "Automations",
  "/galaxy": "Galaxy",
  "/cs-management": "CS Management",
  "/sequences": "Sequences",
  "/templates": "Templates",
  "/messaging": "Messaging",
  "/schedule": "Schedule",
  "/settings": "Settings",
};

export function TopBar() {
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");

  const getPageTitle = () => {
    if (pageTitles[pathname]) return pageTitles[pathname];
    for (const [path, title] of Object.entries(pageTitles)) {
      if (pathname.startsWith(path) && path !== "/") return title;
    }
    return "Dashboard";
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 lg:px-6 border-b border-border bg-background/80 backdrop-blur-xl">
      {/* Page title */}
      <div className="pl-12 lg:pl-0">
        <h1 className="text-lg font-semibold text-foreground">
          {getPageTitle()}
        </h1>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary border border-border">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search leads, opportunities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none w-48"
          />
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Quick Add */}
        <button className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 transition-colors">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Deal</span>
        </button>
      </div>
    </header>
  );
}
