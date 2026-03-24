"use client";

import { useState } from "react";
import {
  Users,
  UserCheck,
  PhoneCall,
  TrendingUp,
  Search,
  ChevronDown,
  Plus,
  MoreHorizontal,
  Mail,
  Building2,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";

type LeadStatus = "New" | "Contacted" | "Qualified" | "Converted" | "Lost";

interface Lead {
  id: string;
  name: string;
  email: string;
  company: string;
  status: LeadStatus;
  source: string;
  value: number;
  lastContact: string;
}

const leads: Lead[] = [
  { id: "1", name: "Sarah Johnson", email: "sarah@techcorp.io", company: "TechCorp", status: "Qualified", source: "Website", value: 45000, lastContact: "2026-03-22" },
  { id: "2", name: "Michael Chen", email: "mchen@innovate.co", company: "Innovate Labs", status: "New", source: "Referral", value: 28000, lastContact: "2026-03-23" },
  { id: "3", name: "Emily Rodriguez", email: "emily.r@globalfin.com", company: "Global Finance", status: "Contacted", source: "LinkedIn", value: 92000, lastContact: "2026-03-20" },
  { id: "4", name: "David Park", email: "dpark@nexusai.dev", company: "Nexus AI", status: "Converted", source: "Cold Email", value: 67000, lastContact: "2026-03-18" },
  { id: "5", name: "Lisa Thompson", email: "lisa.t@brightedge.io", company: "BrightEdge", status: "Qualified", source: "Website", value: 35000, lastContact: "2026-03-21" },
  { id: "6", name: "James Wilson", email: "jwilson@apex.co", company: "Apex Solutions", status: "Lost", source: "Trade Show", value: 54000, lastContact: "2026-03-10" },
  { id: "7", name: "Anna Kowalski", email: "anna.k@streamline.io", company: "Streamline Inc", status: "Contacted", source: "Referral", value: 41000, lastContact: "2026-03-19" },
  { id: "8", name: "Robert Chang", email: "rchang@velocity.tech", company: "Velocity Tech", status: "New", source: "LinkedIn", value: 73000, lastContact: "2026-03-24" },
  { id: "9", name: "Maria Santos", email: "msantos@cloudpeak.com", company: "CloudPeak", status: "Qualified", source: "Website", value: 58000, lastContact: "2026-03-17" },
  { id: "10", name: "Kevin O'Brien", email: "kobrien@datavault.co", company: "DataVault", status: "Converted", source: "Cold Email", value: 86000, lastContact: "2026-03-15" },
];

const statusConfig: Record<LeadStatus, { bg: string; text: string }> = {
  New: { bg: "bg-blue-500/10", text: "text-blue-400" },
  Contacted: { bg: "bg-yellow-500/10", text: "text-yellow-400" },
  Qualified: { bg: "bg-purple-500/10", text: "text-purple-400" },
  Converted: { bg: "bg-emerald-500/10", text: "text-emerald-400" },
  Lost: { bg: "bg-red-500/10", text: "text-red-400" },
};

const kpiCards = [
  { label: "Total Leads", value: leads.length, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
  { label: "Qualified", value: leads.filter((l) => l.status === "Qualified").length, icon: UserCheck, color: "text-purple-400", bg: "bg-purple-500/10" },
  { label: "Contacted", value: leads.filter((l) => l.status === "Contacted").length, icon: PhoneCall, color: "text-yellow-400", bg: "bg-yellow-500/10" },
  { label: "Converted", value: leads.filter((l) => l.status === "Converted").length, icon: TrendingUp, color: "text-emerald-400", bg: "bg-emerald-500/10" },
];

export default function LeadsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All Statuses");
  const [activeTab, setActiveTab] = useState<"all" | "archived">("all");

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      searchQuery === "" ||
      lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.company.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "All Statuses" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Lead Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track and manage your sales leads
          </p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors">
          <Plus className="h-4 w-4" />
          New Lead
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

      {/* Filters & Tabs */}
      <div className="bg-card rounded-xl border">
        <div className="p-4 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("all")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-colors",
                activeTab === "all"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All Leads
            </button>
            <button
              onClick={() => setActiveTab("archived")}
              className={cn(
                "px-4 py-1.5 rounded-lg text-sm font-medium transition-colors",
                activeTab === "archived"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Archived
            </button>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search leads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-64 rounded-lg border bg-background pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none rounded-lg border bg-background px-4 py-2 pr-9 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
              >
                <option>All Statuses</option>
                <option>New</option>
                <option>Contacted</option>
                <option>Qualified</option>
                <option>Converted</option>
                <option>Lost</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="px-4 py-3 font-medium text-muted-foreground">Name</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Company</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Source</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Value</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Last Contact</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {activeTab === "archived" ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    No archived leads
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    No leads found matching your criteria
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const initials = lead.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase();
                  const status = statusConfig[lead.status];

                  return (
                    <tr
                      key={lead.id}
                      className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                            {initials}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{lead.name}</p>
                            <p className="text-xs text-muted-foreground">{lead.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 text-foreground">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          {lead.company}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                            status.bg,
                            status.text
                          )}
                        >
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-foreground">{lead.source}</td>
                      <td className="px-4 py-3 text-foreground font-medium">
                        {formatCurrency(lead.value)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(lead.lastContact).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                            <Mail className="h-4 w-4" />
                          </button>
                          <button className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </div>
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
