"use client";

import { usePathname } from "next/navigation";
import { DateRangePicker } from "./date-range-picker";
import { PlatformFilter } from "./platform-filter";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/attribution": "Attribution",
  "/creative": "Creative Analytics",
  "/journeys": "Customer Journeys",
  "/insights": "AI Insights",
  "/budget": "Budget Management",
  "/integrations": "Integrations",
  "/settings": "Settings",
  "/settings/team": "Team Management",
};

export function TopBar() {
  const pathname = usePathname();

  const getPageTitle = () => {
    if (pageTitles[pathname]) return pageTitles[pathname];
    // Check for partial matches
    for (const [path, title] of Object.entries(pageTitles)) {
      if (pathname.startsWith(path) && path !== "/") return title;
    }
    return "Dashboard";
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 lg:px-6 border-b border-border bg-background/80 backdrop-blur-xl">
      {/* Page title - shifted right on mobile for hamburger menu */}
      <div className="pl-12 lg:pl-0">
        <h1 className="text-lg font-semibold text-foreground">
          {getPageTitle()}
        </h1>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="hidden md:block">
          <PlatformFilter />
        </div>
        <DateRangePicker />
      </div>
    </header>
  );
}
