"use client";

import { useState } from "react";
import {
  Users,
  DollarSign,
  HeartPulse,
  Rocket,
  AlertTriangle,
  Search,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Segment = "Enterprise" | "SMB" | "Mid-Market";
type OnboardingStatus = "Complete" | "In Progress" | "Not Started";

interface Client {
  id: string;
  name: string;
  segment: Segment;
  onboarding: OnboardingStatus;
  onboardingPercent: number;
  health: number;
  renewal: string;
  arr: number;
}

const clients: Client[] = [
  { id: "1", name: "Acme Corporation", segment: "Enterprise", onboarding: "Complete", onboardingPercent: 100, health: 92, renewal: "2026-09-15", arr: 480000 },
  { id: "2", name: "TechNova Inc", segment: "Mid-Market", onboarding: "In Progress", onboardingPercent: 65, health: 78, renewal: "2026-07-01", arr: 240000 },
  { id: "3", name: "Bright Solutions", segment: "SMB", onboarding: "Complete", onboardingPercent: 100, health: 85, renewal: "2026-11-20", arr: 96000 },
  { id: "4", name: "GlobalEdge Partners", segment: "Enterprise", onboarding: "In Progress", onboardingPercent: 40, health: 45, renewal: "2026-06-10", arr: 620000 },
  { id: "5", name: "Nimbus Analytics", segment: "Mid-Market", onboarding: "Complete", onboardingPercent: 100, health: 88, renewal: "2026-12-05", arr: 180000 },
  { id: "6", name: "Vertex Labs", segment: "SMB", onboarding: "Not Started", onboardingPercent: 0, health: 30, renewal: "2026-05-22", arr: 72000 },
  { id: "7", name: "Cascade Systems", segment: "Enterprise", onboarding: "In Progress", onboardingPercent: 80, health: 71, renewal: "2026-08-18", arr: 540000 },
  { id: "8", name: "Pinnacle Group", segment: "Mid-Market", onboarding: "Complete", onboardingPercent: 100, health: 62, renewal: "2026-10-30", arr: 168000 },
];

const segmentConfig: Record<Segment, { bg: string; text: string }> = {
  Enterprise: { bg: "bg-purple-500/10", text: "text-purple-400" },
  SMB: { bg: "bg-blue-500/10", text: "text-blue-400" },
  "Mid-Market": { bg: "bg-amber-500/10", text: "text-amber-400" },
};

function getHealthColor(score: number) {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-amber-400";
  return "text-red-400";
}

function getHealthBg(score: number) {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-500";
  return "bg-red-500";
}

const kpiCards = [
  { label: "Total Clients", value: "48", icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
  { label: "Total ARR", value: "$2.4M", icon: DollarSign, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  { label: "Avg Health Score", value: "78%", icon: HeartPulse, color: "text-amber-400", bg: "bg-amber-500/10" },
  { label: "In Onboarding", value: "5", icon: Rocket, color: "text-purple-400", bg: "bg-purple-500/10" },
  { label: "At Risk", value: "3", icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10" },
];

export default function CSManagementPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredClients = clients.filter(
    (client) =>
      searchQuery === "" ||
      client.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Customer Success Hub</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor client health, onboarding, and renewal status
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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

      {/* Clients Table */}
      <div className="bg-card rounded-xl border">
        <div className="p-4 border-b flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-foreground">Clients</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-64 rounded-lg border bg-background pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="px-4 py-3 font-medium text-muted-foreground">Client Name</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Segment</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Onboarding</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Health</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Renewal</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    No clients found matching your search
                  </td>
                </tr>
              ) : (
                filteredClients.map((client) => {
                  const seg = segmentConfig[client.segment];
                  return (
                    <tr
                      key={client.id}
                      className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{client.name}</p>
                        <p className="text-xs text-muted-foreground">
                          ${(client.arr / 1000).toFixed(0)}K ARR
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                            seg.bg,
                            seg.text
                          )}
                        >
                          {client.segment}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-24 h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                client.onboardingPercent === 100
                                  ? "bg-emerald-500"
                                  : client.onboardingPercent > 0
                                  ? "bg-amber-500"
                                  : "bg-muted-foreground/30"
                              )}
                              style={{ width: `${client.onboardingPercent}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {client.onboarding}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn("h-full rounded-full", getHealthBg(client.health))}
                              style={{ width: `${client.health}%` }}
                            />
                          </div>
                          <span className={cn("text-sm font-semibold", getHealthColor(client.health))}>
                            {client.health}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(client.renewal).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <button className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
