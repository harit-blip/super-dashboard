"use client";

import { useState } from "react";
import {
  Search,
  SlidersHorizontal,
  DollarSign,
  TrendingUp,
  Trophy,
  LayoutGrid,
  List,
  Building2,
  User,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

// ---------- Types ----------

interface Deal {
  id: string;
  name: string;
  company: string;
  value: number;
  owner: { name: string; avatar: string };
  stage: string;
}

type Tab = "all" | "active" | "won" | "lost";
type ViewMode = "board" | "list";

// ---------- Stage config ----------

const stages = [
  { key: "new", label: "New", color: "bg-emerald-500", textColor: "text-emerald-400", badgeBg: "bg-emerald-500/15" },
  { key: "discovery", label: "Discovery", color: "bg-yellow-500", textColor: "text-yellow-400", badgeBg: "bg-yellow-500/15" },
  { key: "proposal", label: "Proposal", color: "bg-orange-500", textColor: "text-orange-400", badgeBg: "bg-orange-500/15" },
  { key: "negotiation", label: "Negotiation", color: "bg-red-500", textColor: "text-red-400", badgeBg: "bg-red-500/15" },
  { key: "closed_won", label: "Closed Won", color: "bg-blue-500", textColor: "text-blue-400", badgeBg: "bg-blue-500/15" },
] as const;

// ---------- Mock data ----------

const mockDeals: Deal[] = [
  // New
  { id: "1", name: "Enterprise Platform Deal", company: "Acme Corp", value: 85000, owner: { name: "Sarah Chen", avatar: "SC" }, stage: "new" },
  { id: "2", name: "Annual SaaS License", company: "Globex Inc", value: 42000, owner: { name: "Mike Ross", avatar: "MR" }, stage: "new" },
  { id: "3", name: "Consulting Engagement", company: "Initech", value: 28000, owner: { name: "Emily Tran", avatar: "ET" }, stage: "new" },
  // Discovery
  { id: "4", name: "Data Migration Project", company: "Hooli", value: 120000, owner: { name: "Sarah Chen", avatar: "SC" }, stage: "discovery" },
  { id: "5", name: "Cloud Infrastructure", company: "Pied Piper", value: 95000, owner: { name: "James Liu", avatar: "JL" }, stage: "discovery" },
  { id: "6", name: "Security Audit Package", company: "Umbrella Corp", value: 35000, owner: { name: "Mike Ross", avatar: "MR" }, stage: "discovery" },
  // Proposal
  { id: "7", name: "Marketing Automation Suite", company: "Wayne Enterprises", value: 150000, owner: { name: "Emily Tran", avatar: "ET" }, stage: "proposal" },
  { id: "8", name: "CRM Integration", company: "Stark Industries", value: 67000, owner: { name: "James Liu", avatar: "JL" }, stage: "proposal" },
  // Negotiation
  { id: "9", name: "Full-Stack Redesign", company: "Oscorp", value: 210000, owner: { name: "Sarah Chen", avatar: "SC" }, stage: "negotiation" },
  { id: "10", name: "API Platform License", company: "LexCorp", value: 78000, owner: { name: "Mike Ross", avatar: "MR" }, stage: "negotiation" },
  { id: "11", name: "Support Tier Upgrade", company: "Cyberdyne", value: 45000, owner: { name: "Emily Tran", avatar: "ET" }, stage: "negotiation" },
  // Closed Won
  { id: "12", name: "DevOps Transformation", company: "Wonka Industries", value: 130000, owner: { name: "James Liu", avatar: "JL" }, stage: "closed_won" },
  { id: "13", name: "Analytics Dashboard", company: "Massive Dynamic", value: 55000, owner: { name: "Sarah Chen", avatar: "SC" }, stage: "closed_won" },
];

// ---------- Tabs config ----------

const tabs: { key: Tab; label: string }[] = [
  { key: "all", label: "All Deals" },
  { key: "active", label: "Active Pipeline" },
  { key: "won", label: "Closed Won" },
  { key: "lost", label: "Closed Lost" },
];

// ---------- Component ----------

export default function OpportunitiesPage() {
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [search, setSearch] = useState("");

  const filteredDeals = mockDeals.filter((deal) => {
    if (search) {
      const q = search.toLowerCase();
      if (
        !deal.name.toLowerCase().includes(q) &&
        !deal.company.toLowerCase().includes(q)
      )
        return false;
    }
    if (activeTab === "active") return deal.stage !== "closed_won";
    if (activeTab === "won") return deal.stage === "closed_won";
    if (activeTab === "lost") return false;
    return true;
  });

  const dealsPerStage = (stageKey: string) =>
    filteredDeals.filter((d) => d.stage === stageKey);

  // ---------- KPI cards ----------

  const kpis = [
    {
      label: "Total Pipeline Value",
      value: formatCurrency(1200000, "USD", true),
      icon: DollarSign,
      iconBg: "bg-emerald-500/15",
      iconColor: "text-emerald-400",
    },
    {
      label: "Active Deals",
      value: "67",
      icon: TrendingUp,
      iconBg: "bg-blue-500/15",
      iconColor: "text-blue-400",
    },
    {
      label: "Closed Won",
      value: "23",
      icon: Trophy,
      iconBg: "bg-amber-500/15",
      iconColor: "text-amber-400",
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Opportunities</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Track and manage your sales pipeline
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px",
              activeTab === tab.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search + Filter + View toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search deals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <button className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <SlidersHorizontal className="h-4 w-4" />
          + Filter
        </button>

        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1 ml-auto">
          <button
            onClick={() => setViewMode("board")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              viewMode === "board"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="h-4 w-4" />
            Board
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              viewMode === "list"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <List className="h-4 w-4" />
            List
          </button>
        </div>
      </div>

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
              <p className="text-xl font-semibold text-foreground">{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Board / List view */}
      {viewMode === "board" ? (
        <div className="flex gap-4 overflow-x-auto pb-4 -mx-6 px-6">
          {stages.map((stage) => {
            const deals = dealsPerStage(stage.key);
            return (
              <div
                key={stage.key}
                className="flex flex-col min-w-[280px] w-[280px] shrink-0 rounded-xl border border-border bg-card"
              >
                {/* Column header */}
                <div className="flex items-center justify-between p-3 border-b border-border">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold",
                      stage.badgeBg,
                      stage.textColor
                    )}
                  >
                    <span
                      className={cn("h-2 w-2 rounded-full", stage.color)}
                    />
                    {stage.label}
                  </span>
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-muted px-1.5 text-xs font-medium text-muted-foreground">
                    {deals.length}
                  </span>
                </div>

                {/* Deal cards */}
                <div className="flex flex-col gap-2 p-2">
                  {deals.length === 0 && (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      No deals
                    </p>
                  )}
                  {deals.map((deal) => (
                    <div
                      key={deal.id}
                      className="rounded-lg border border-border bg-background p-3 hover:border-primary/40 transition-colors cursor-pointer"
                    >
                      <p className="text-sm font-medium text-foreground truncate">
                        {deal.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Building2 className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground truncate">
                          {deal.company}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <span className="text-sm font-semibold text-foreground">
                          {formatCurrency(deal.value)}
                        </span>
                        <div
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary"
                          title={deal.owner.name}
                        >
                          {deal.owner.avatar}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List view */
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="grid grid-cols-[1fr_1fr_120px_120px_48px] gap-4 px-4 py-3 border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <span>Deal</span>
            <span>Company</span>
            <span>Value</span>
            <span>Stage</span>
            <span />
          </div>
          {filteredDeals.map((deal) => {
            const stage = stages.find((s) => s.key === deal.stage);
            return (
              <div
                key={deal.id}
                className="grid grid-cols-[1fr_1fr_120px_120px_48px] gap-4 items-center px-4 py-3 border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
              >
                <span className="text-sm font-medium text-foreground truncate">
                  {deal.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm text-muted-foreground truncate">
                    {deal.company}
                  </span>
                </div>
                <span className="text-sm font-semibold text-foreground">
                  {formatCurrency(deal.value)}
                </span>
                {stage && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium w-fit",
                      stage.badgeBg,
                      stage.textColor
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", stage.color)} />
                    {stage.label}
                  </span>
                )}
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary"
                  title={deal.owner.name}
                >
                  {deal.owner.avatar}
                </div>
              </div>
            );
          })}
          {filteredDeals.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No deals found
            </p>
          )}
        </div>
      )}
    </div>
  );
}
