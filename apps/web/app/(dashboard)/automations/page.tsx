"use client";

import { useState } from "react";
import {
  Zap,
  Play,
  Pause,
  CheckCircle2,
  Search,
  ChevronDown,
  Plus,
  Mail,
  AlertTriangle,
  Sparkles,
  Clock,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AutomationRule {
  id: string;
  name: string;
  description: string;
  entity: string;
  active: boolean;
  trigger: string;
  lastTriggered: string;
}

const mockRules: AutomationRule[] = [
  {
    id: "1",
    name: "Welcome Email for New Leads",
    description:
      "Automatically send a welcome email when a new lead is created in the system",
    entity: "Lead",
    active: true,
    trigger: "On Create",
    lastTriggered: "Mar 24, 2026",
  },
  {
    id: "2",
    name: "Big Deal Alert",
    description:
      "Create a task for the sales manager when a deal value exceeds $1,000,000",
    entity: "Deal",
    active: true,
    trigger: "On Update",
    lastTriggered: "Mar 22, 2026",
  },
  {
    id: "3",
    name: "Deal Won Celebration",
    description:
      "Send a celebration email to the team when a deal status changes to Won",
    entity: "Deal",
    active: true,
    trigger: "On Status Change",
    lastTriggered: "Mar 20, 2026",
  },
  {
    id: "4",
    name: "Stale Lead Reminder",
    description:
      "Notify the assigned rep when a lead has not been contacted in 14 days",
    entity: "Lead",
    active: false,
    trigger: "Scheduled",
    lastTriggered: "Mar 10, 2026",
  },
];

const kpiCards = [
  {
    label: "Total Rules",
    value: "5",
    icon: Zap,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    label: "Active",
    value: "3",
    icon: Play,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  {
    label: "Disabled",
    value: "2",
    icon: Pause,
    color: "text-yellow-400",
    bg: "bg-yellow-500/10",
  },
  {
    label: "Success Rate",
    value: "87%",
    icon: CheckCircle2,
    color: "text-purple-400",
    bg: "bg-purple-500/10",
  },
];

const templates = [
  {
    name: "Welcome Email",
    description: "Send automated email to new leads",
    icon: Mail,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    name: "Big Deal Alert",
    description: "Create task for manager on deals > 1M",
    icon: AlertTriangle,
    color: "text-red-400",
    bg: "bg-red-500/10",
  },
  {
    name: "Deal Won",
    description: "Send celebration email when deal is won",
    icon: Sparkles,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
];

const entityColors: Record<string, { bg: string; text: string }> = {
  Lead: { bg: "bg-blue-500/10", text: "text-blue-400" },
  Deal: { bg: "bg-purple-500/10", text: "text-purple-400" },
};

export default function AutomationsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [entityFilter, setEntityFilter] = useState("All Entities");
  const [activeTab, setActiveTab] = useState<"active" | "log">("active");
  const [rules, setRules] = useState(mockRules);

  const filteredRules = rules.filter((rule) => {
    const matchesSearch =
      searchQuery === "" ||
      rule.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rule.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesEntity =
      entityFilter === "All Entities" || rule.entity === entityFilter;
    return matchesSearch && matchesEntity;
  });

  const activeRules = filteredRules.filter((r) => r.active);

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Automations</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage rules and automated workflows
          </p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 transition-colors">
          <Plus className="h-4 w-4" />
          New Rule
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-card rounded-xl border p-5 flex items-center gap-4"
          >
            <div className={cn("rounded-lg p-2.5", kpi.bg)}>
              <kpi.icon className={cn("h-5 w-5", kpi.color)} />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{kpi.label}</p>
              <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="bg-card rounded-xl border">
        <div className="p-4 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("active")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-colors",
                activeTab === "active"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Active Rules
            </button>
            <button
              onClick={() => setActiveTab("log")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-colors",
                activeTab === "log"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Execution Log
            </button>
          </div>
        </div>

        {activeTab === "active" && (
          <div className="p-4 space-y-6">
            {/* Quick Templates */}
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">
                Quick Templates
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {templates.map((tpl) => (
                  <button
                    key={tpl.name}
                    className="flex items-center gap-3 rounded-xl border bg-background p-4 text-left hover:border-muted-foreground/30 transition-colors"
                  >
                    <div className={cn("rounded-lg p-2.5", tpl.bg)}>
                      <tpl.icon className={cn("h-5 w-5", tpl.color)} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {tpl.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tpl.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Search & Filter */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search rules..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border bg-background pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div className="relative">
                <select
                  value={entityFilter}
                  onChange={(e) => setEntityFilter(e.target.value)}
                  className="appearance-none rounded-lg border bg-background px-4 py-2 pr-9 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                >
                  <option>All Entities</option>
                  <option>Lead</option>
                  <option>Deal</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            {/* Active Rules List */}
            <div>
              <h3 className="text-sm font-medium text-foreground mb-3">
                Active Rules ({activeRules.length})
              </h3>
              <div className="space-y-3">
                {filteredRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-xl border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-medium text-foreground truncate">
                          {rule.name}
                        </h4>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
                            entityColors[rule.entity]?.bg,
                            entityColors[rule.entity]?.text
                          )}
                        >
                          {rule.entity}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {rule.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Zap className="h-3 w-3" />
                          {rule.trigger}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Last triggered: {rule.lastTriggered}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleRule(rule.id)}
                      className="flex items-center gap-2 shrink-0"
                      title={rule.active ? "Disable rule" : "Enable rule"}
                    >
                      {rule.active ? (
                        <ToggleRight className="h-7 w-7 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="h-7 w-7 text-muted-foreground" />
                      )}
                      <span
                        className={cn(
                          "text-xs font-medium",
                          rule.active
                            ? "text-emerald-400"
                            : "text-muted-foreground"
                        )}
                      >
                        {rule.active ? "Active" : "Inactive"}
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "log" && (
          <div className="p-8 text-center text-muted-foreground">
            <Clock className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm font-medium">Execution log is empty</p>
            <p className="text-xs mt-1">
              Rule execution history will appear here
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
