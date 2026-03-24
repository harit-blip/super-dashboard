"use client";

import {
  Zap,
  Target,
  CheckCircle2,
  TrendingUp,
  Phone,
  Mail,
  CalendarCheck,
  Play,
  Clock,
  User,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PriorityAction {
  id: string;
  title: string;
  description: string;
  contact: string;
  company: string;
  priority: "high" | "medium" | "low";
  actionType: "Call" | "Email" | "Meeting";
}

interface RecentAction {
  id: string;
  action: string;
  contact: string;
  type: "Call" | "Email" | "Meeting";
  outcome: string;
  time: string;
}

const priorityActions: PriorityAction[] = [
  {
    id: "1",
    title: "Re-engage Enterprise Lead",
    description:
      "Sarah Johnson hasn't responded in 5 days. High-value deal at risk — send a personalized follow-up referencing the ROI discussion.",
    contact: "Sarah Johnson",
    company: "TechCorp",
    priority: "high",
    actionType: "Email",
  },
  {
    id: "2",
    title: "Schedule Product Demo",
    description:
      "Michael Chen requested a demo during the last call. Strike while interest is high — slot available tomorrow at 2 PM.",
    contact: "Michael Chen",
    company: "Innovate Labs",
    priority: "high",
    actionType: "Meeting",
  },
  {
    id: "3",
    title: "Follow Up on Proposal",
    description:
      "Proposal sent 3 days ago with no response. A brief check-in call could move this forward quickly.",
    contact: "Emily Rodriguez",
    company: "Global Finance",
    priority: "medium",
    actionType: "Call",
  },
  {
    id: "4",
    title: "Nurture New Signup",
    description:
      "David Park just signed up for a free trial. Send onboarding resources and offer a quick orientation call.",
    contact: "David Park",
    company: "Nexus AI",
    priority: "medium",
    actionType: "Email",
  },
  {
    id: "5",
    title: "Upsell Opportunity Detected",
    description:
      "Usage analytics show Lisa's team maxing out current plan limits. Perfect timing for an upgrade conversation.",
    contact: "Lisa Thompson",
    company: "BrightEdge",
    priority: "low",
    actionType: "Call",
  },
  {
    id: "6",
    title: "Quarterly Review Check-in",
    description:
      "Q1 review window is approaching. Proactively schedule a business review to reinforce value and surface expansion needs.",
    contact: "James Wilson",
    company: "Apex Solutions",
    priority: "low",
    actionType: "Meeting",
  },
];

const recentActions: RecentAction[] = [
  {
    id: "1",
    action: "Sent follow-up email",
    contact: "Anna Kowalski",
    type: "Email",
    outcome: "Opened",
    time: "12 min ago",
  },
  {
    id: "2",
    action: "Completed discovery call",
    contact: "Robert Chang",
    type: "Call",
    outcome: "Qualified",
    time: "1 hr ago",
  },
  {
    id: "3",
    action: "Booked product demo",
    contact: "Maria Santos",
    type: "Meeting",
    outcome: "Confirmed",
    time: "2 hrs ago",
  },
  {
    id: "4",
    action: "Sent pricing proposal",
    contact: "Kevin O'Brien",
    type: "Email",
    outcome: "Delivered",
    time: "3 hrs ago",
  },
  {
    id: "5",
    action: "Left voicemail",
    contact: "Sarah Johnson",
    type: "Call",
    outcome: "No answer",
    time: "5 hrs ago",
  },
];

const priorityConfig = {
  high: { dot: "bg-red-500", label: "High" },
  medium: { dot: "bg-yellow-500", label: "Medium" },
  low: { dot: "bg-emerald-500", label: "Low" },
};

const actionTypeConfig = {
  Call: {
    icon: Phone,
    bg: "bg-blue-500/10",
    text: "text-blue-400",
  },
  Email: {
    icon: Mail,
    bg: "bg-purple-500/10",
    text: "text-purple-400",
  },
  Meeting: {
    icon: CalendarCheck,
    bg: "bg-amber-500/10",
    text: "text-amber-400",
  },
};

const kpiCards = [
  {
    label: "Recommendations",
    value: "24",
    icon: Target,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    label: "Actions Taken",
    value: "156",
    icon: CheckCircle2,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
  },
  {
    label: "Success Rate",
    value: "73%",
    icon: TrendingUp,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
  },
];

export default function ActNowPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Act Now Engine
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI-powered engagement recommendations
          </p>
        </div>
        <button
          className={cn(
            "inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white",
            "hover:bg-emerald-500 transition-colors"
          )}
        >
          <Play className="h-4 w-4" />
          Start Engine
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="bg-card rounded-xl border p-5 flex items-center gap-4"
            >
              <div
                className={cn(
                  "flex items-center justify-center h-10 w-10 rounded-lg",
                  kpi.bg
                )}
              >
                <Icon className={cn("h-5 w-5", kpi.color)} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
                <p className="text-xl font-bold text-foreground">{kpi.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Priority Actions */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">
          Priority Actions
        </h2>
        <div className="space-y-3">
          {priorityActions.map((action) => {
            const priority = priorityConfig[action.priority];
            const actionType = actionTypeConfig[action.actionType];
            const ActionIcon = actionType.icon;

            return (
              <div
                key={action.id}
                className={cn(
                  "bg-card rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center gap-4",
                  "hover:border-muted-foreground/30 transition-colors"
                )}
              >
                {/* Priority Dot + Content */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="pt-1.5">
                    <span
                      className={cn(
                        "block h-2.5 w-2.5 rounded-full",
                        priority.dot
                      )}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-sm font-bold text-foreground">
                      {action.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {action.description}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {action.contact}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {action.company}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Type Badge + Button */}
                <div className="flex items-center gap-3 sm:flex-shrink-0">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                      actionType.bg,
                      actionType.text
                    )}
                  >
                    <ActionIcon className="h-3 w-3" />
                    {action.actionType}
                  </span>
                  <button
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white",
                      "hover:bg-emerald-500 transition-colors whitespace-nowrap"
                    )}
                  >
                    <Zap className="h-3 w-3" />
                    Take Action
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Actions */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">
          Recent Actions
        </h2>
        <div className="bg-card rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Action
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Contact
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Type
                </th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Outcome
                </th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentActions.map((item) => {
                const typeConf = actionTypeConfig[item.type];
                const TypeIcon = typeConf.icon;
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-4 py-3 text-foreground">
                      {item.action}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.contact}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                          typeConf.bg,
                          typeConf.text
                        )}
                      >
                        <TypeIcon className="h-3 w-3" />
                        {item.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.outcome}
                    </td>
                    <td className="px-4 py-3 text-right text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {item.time}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
