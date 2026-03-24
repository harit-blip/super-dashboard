"use client";

import { useState } from "react";
import {
  Search,
  LayoutDashboard,
  Building2,
  Users,
  ShieldCheck,
  FileText,
  GitBranch,
  Tags,
  ClipboardList,
  SlidersHorizontal,
  Plug,
  User,
  Bell,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";

const sidebarSections = [
  {
    label: null,
    items: [
      { key: "dashboard", label: "Dashboard Overview", icon: LayoutDashboard, active: true },
    ],
  },
  {
    label: "GENERAL",
    items: [
      { key: "organization", label: "Organization Settings", icon: Building2 },
      { key: "team", label: "Team & Users", icon: Users },
      { key: "permissions", label: "Permissions & Roles", icon: ShieldCheck },
      { key: "audit", label: "Audit Log", icon: FileText },
    ],
  },
  {
    label: "SYSTEM SETTINGS",
    items: [
      { key: "pipeline", label: "Pipeline Stages", icon: GitBranch },
      { key: "tags", label: "System Tags", icon: Tags },
      { key: "onboarding", label: "Onboarding Templates", icon: ClipboardList },
      { key: "fields", label: "Custom Fields", icon: SlidersHorizontal },
      { key: "integrations", label: "Integrations", icon: Plug },
    ],
  },
  {
    label: "PERSONAL",
    items: [
      { key: "profile", label: "My Profile", icon: User },
      { key: "notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: null,
    items: [
      { key: "security", label: "Security", icon: Lock },
    ],
  },
];

const settingCards = [
  {
    icon: Building2,
    title: "Organization Settings",
    description: "Manage company details, branding, logo and primary currency",
  },
  {
    icon: Users,
    title: "Team & Users",
    description: "View team members and manage user access levels",
  },
  {
    icon: ShieldCheck,
    title: "Permissions & Roles",
    description: "Admin control for user permissions and approvals",
  },
  {
    icon: FileText,
    title: "Audit Log",
    description: "View system logs and track changes across the platform",
  },
  {
    icon: GitBranch,
    title: "Pipeline Stages",
    description: "Customize sales pipeline stages and automated checklists",
  },
  {
    icon: Tags,
    title: "System Tags",
    description: "Manage global system tags for leads and opportunities",
  },
  {
    icon: ClipboardList,
    title: "Onboarding Templates",
    description: "Configure onboarding templates and tasks for new clients",
  },
  {
    icon: SlidersHorizontal,
    title: "Custom Fields",
    description: "Add custom data fields to leads and opportunities",
  },
  {
    icon: Plug,
    title: "Integrations",
    description: "Connect external services like Google, Slack, and Hubspot",
  },
  {
    icon: User,
    title: "My Profile",
    description: "Update your personal profile information and password",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Manage email alerts and system notifications",
  },
];

export default function SettingsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeItem, setActiveItem] = useState("dashboard");

  const filteredCards = settingCards.filter(
    (card) =>
      card.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Settings Hub</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Central control panel for your organization and preferences
        </p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Find a setting..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
        />
      </div>

      <div className="flex gap-6">
        {/* Sidebar Navigation */}
        <aside className="w-64 shrink-0 hidden lg:block">
          <nav className="space-y-1">
            {sidebarSections.map((section, sIdx) => (
              <div key={sIdx}>
                {section.label && (
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-3 pt-4 pb-1.5">
                    {section.label}
                  </p>
                )}
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeItem === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => setActiveItem(item.key)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                        isActive
                          ? "bg-brand-600/10 text-brand-400"
                          : "text-muted-foreground hover:text-foreground hover:bg-card"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Security note */}
          <div className="mt-6 px-3">
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              All setting changes are logged in the audit log and backed up automatically.
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          <div className="bg-card rounded-xl border p-6">
            <h2 className="text-lg font-semibold text-foreground">Settings Dashboard</h2>
            <p className="text-sm text-muted-foreground mt-1 mb-6">
              Manage your organization, team, and personal preferences from one central hub.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCards.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.title}
                    className="flex items-start gap-4 p-4 rounded-xl border border-border bg-secondary/50 hover:bg-secondary transition-colors text-left group"
                  >
                    <div className="w-10 h-10 rounded-lg bg-brand-600/10 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-brand-400" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-foreground group-hover:text-brand-400 transition-colors">
                        {card.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
