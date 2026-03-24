"use client";

import { useState } from "react";
import {
  RefreshCw,
  FileSpreadsheet,
  ChevronDown,
  Search,
  BarChart3,
  LayoutDashboard,
  TrendingUp,
  PieChart,
  Activity,
  Settings2,
  User,
  Sparkles,
  DollarSign,
  Trophy,
  Target,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

// ---------- Types ----------

interface Opportunity {
  id: string;
  name: string;
  client: string;
  value: number;
  stage: string;
  stageColor: string;
  stageBg: string;
  createdAt: string;
  expectedClose: string;
}

type ReportType =
  | "detailed"
  | "opportunities"
  | "sales"
  | "conversion"
  | "activity"
  | "custom"
  | "personal"
  | "ai";

// ---------- Sidebar nav items ----------

const reportNavItems: { key: ReportType; label: string; icon: typeof BarChart3 }[] = [
  { key: "detailed", label: "Detailed Report", icon: BarChart3 },
  { key: "opportunities", label: "Opportunities Dashboard", icon: LayoutDashboard },
  { key: "sales", label: "Sales Performance", icon: TrendingUp },
  { key: "conversion", label: "Conversion Rates", icon: PieChart },
  { key: "activity", label: "Activity Report", icon: Activity },
  { key: "custom", label: "Custom Reports", icon: Settings2 },
  { key: "personal", label: "Personal Dashboard", icon: User },
  { key: "ai", label: "AI Insights", icon: Sparkles },
];

// ---------- Mock data ----------

const mockOpportunities: Opportunity[] = [
  {
    id: "1",
    name: "Enterprise Platform Deal",
    client: "Acme Corp",
    value: 85000,
    stage: "Proposal",
    stageColor: "text-orange-400",
    stageBg: "bg-orange-500/15",
    createdAt: "2026-01-15",
    expectedClose: "2026-04-10",
  },
  {
    id: "2",
    name: "Annual SaaS License",
    client: "Globex Inc",
    value: 42000,
    stage: "Discovery",
    stageColor: "text-yellow-400",
    stageBg: "bg-yellow-500/15",
    createdAt: "2026-02-03",
    expectedClose: "2026-05-20",
  },
  {
    id: "3",
    name: "Data Migration Project",
    client: "Hooli",
    value: 120000,
    stage: "Negotiation",
    stageColor: "text-red-400",
    stageBg: "bg-red-500/15",
    createdAt: "2025-11-22",
    expectedClose: "2026-03-30",
  },
  {
    id: "4",
    name: "Cloud Infrastructure",
    client: "Pied Piper",
    value: 95000,
    stage: "Closed Won",
    stageColor: "text-blue-400",
    stageBg: "bg-blue-500/15",
    createdAt: "2025-12-08",
    expectedClose: "2026-02-28",
  },
  {
    id: "5",
    name: "Marketing Automation Suite",
    client: "Wayne Enterprises",
    value: 150000,
    stage: "New",
    stageColor: "text-emerald-400",
    stageBg: "bg-emerald-500/15",
    createdAt: "2026-03-01",
    expectedClose: "2026-06-15",
  },
  {
    id: "6",
    name: "Security Audit Package",
    client: "Umbrella Corp",
    value: 35000,
    stage: "Proposal",
    stageColor: "text-orange-400",
    stageBg: "bg-orange-500/15",
    createdAt: "2026-02-18",
    expectedClose: "2026-05-05",
  },
];

// ---------- Component ----------

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>("detailed");
  const [searchClient, setSearchClient] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const filteredOpportunities = mockOpportunities.filter((opp) => {
    if (searchClient) {
      const q = searchClient.toLowerCase();
      if (
        !opp.client.toLowerCase().includes(q) &&
        !opp.name.toLowerCase().includes(q)
      )
        return false;
    }
    if (stageFilter !== "all" && opp.stage !== stageFilter) return false;
    return true;
  });

  // ---------- KPI cards ----------

  const kpis = [
    {
      label: "Open Opportunities",
      value: "12",
      icon: Target,
      iconBg: "bg-emerald-500/15",
      iconColor: "text-emerald-400",
    },
    {
      label: "Closed Won Deals",
      value: "23",
      icon: Trophy,
      iconBg: "bg-blue-500/15",
      iconColor: "text-blue-400",
    },
    {
      label: "Total Revenue",
      value: formatCurrency(487500, "USD", true),
      icon: DollarSign,
      iconBg: "bg-amber-500/15",
      iconColor: "text-amber-400",
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive overview of performance, conversions and business
            activity
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground transition-colors">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
          <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            Time Range: All Time
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main layout: sidebar + content */}
      <div className="flex gap-6">
        {/* Left sidebar sub-navigation */}
        <div className="hidden lg:flex flex-col w-56 shrink-0 rounded-xl border border-border bg-card p-2">
          {reportNavItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveReport(item.key)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-left",
                activeReport === item.key
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </button>
          ))}
        </div>

        {/* Right content area */}
        <div className="flex flex-1 flex-col gap-6 min-w-0">
          {/* KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="flex items-center gap-4 rounded-xl border border-border bg-card p-4"
              >
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                    kpi.iconBg
                  )}
                >
                  <kpi.icon className={cn("h-5 w-5", kpi.iconColor)} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.label}</p>
                  <p className="text-xl font-semibold text-foreground">
                    {kpi.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Filters row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search Client"
                value={searchClient}
                onChange={(e) => setSearchClient(e.target.value)}
                className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 appearance-none pr-8 cursor-pointer"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 8px center",
              }}
            >
              <option value="all">All Stages</option>
              <option value="New">New</option>
              <option value="Discovery">Discovery</option>
              <option value="Proposal">Proposal</option>
              <option value="Negotiation">Negotiation</option>
              <option value="Closed Won">Closed Won</option>
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 appearance-none pr-8 cursor-pointer"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 8px center",
              }}
            >
              <option value="all">All Time</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>

          {/* Opportunities Details table */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h2 className="text-sm font-semibold text-foreground">
                Opportunities Details
              </h2>
            </div>

            {/* Table header */}
            <div className="grid grid-cols-[1.5fr_100px_120px_110px_110px] gap-4 px-4 py-3 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
              <span>Opportunity / Client</span>
              <span>Deal Value</span>
              <span>Sales Stage</span>
              <span>Creation Date</span>
              <span>Expected Close</span>
            </div>

            {/* Table rows */}
            {filteredOpportunities.map((opp) => (
              <div
                key={opp.id}
                className="grid grid-cols-[1.5fr_100px_120px_110px_110px] gap-4 items-center px-4 py-3 border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {opp.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {opp.client}
                  </p>
                </div>
                <span className="text-sm font-semibold text-foreground">
                  {formatCurrency(opp.value)}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium w-fit",
                    opp.stageBg,
                    opp.stageColor
                  )}
                >
                  {opp.stage}
                </span>
                <span className="text-sm text-muted-foreground">
                  {opp.createdAt}
                </span>
                <span className="text-sm text-muted-foreground">
                  {opp.expectedClose}
                </span>
              </div>
            ))}

            {filteredOpportunities.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No opportunities found
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
