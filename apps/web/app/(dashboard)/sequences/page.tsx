"use client";

import {
  Users,
  TrendingUp,
  CalendarCheck,
  DollarSign,
  Download,
  Plus,
  ThumbsDown,
  MoreHorizontal,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";

const kpiCards = [
  { label: "Active Prospects", value: "1,250", icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
  { label: "Engagement Rate", value: "34%", icon: TrendingUp, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  { label: "Meetings Booked", value: "42", icon: CalendarCheck, color: "text-purple-400", bg: "bg-purple-500/10" },
  { label: "Pipeline Generated", value: "$1.2M", icon: DollarSign, color: "text-amber-400", bg: "bg-amber-500/10" },
];

const funnelSteps = [
  { label: "Sent", value: 5000, color: "bg-blue-500" },
  { label: "Opened", value: 3200, color: "bg-indigo-500" },
  { label: "Clicked", value: 1500, color: "bg-purple-500" },
  { label: "Replied", value: 760, color: "bg-emerald-500" },
];

const negativeReplies = [
  {
    from: "Mark Thompson — VP Sales, Orion Corp",
    preview: "Please remove me from your mailing list. We are not interested in this type of solution at this time.",
    date: "Mar 22, 2026",
  },
  {
    from: "Sarah Lin — CTO, Vortex Digital",
    preview: "We already have an existing contract with a competitor. Do not contact us again.",
    date: "Mar 21, 2026",
  },
  {
    from: "James O'Reilly — Procurement, Atlas Group",
    preview: "This is the third email I've received. Unsubscribe me immediately.",
    date: "Mar 20, 2026",
  },
];

interface Sequence {
  id: string;
  name: string;
  owner: string;
  persona: string;
  replyRate: number;
  meetings: number;
}

const sequences: Sequence[] = [
  { id: "1", name: "Enterprise Cold Outbound Q1", owner: "Alex Rivera", persona: "VP of Engineering", replyRate: 12.4, meetings: 14 },
  { id: "2", name: "SMB Product-Led Nurture", owner: "Jordan Lee", persona: "Product Managers", replyRate: 18.7, meetings: 11 },
  { id: "3", name: "Mid-Market Expansion Play", owner: "Casey Morgan", persona: "Directors of Ops", replyRate: 9.2, meetings: 8 },
  { id: "4", name: "Re-engagement Win-Back", owner: "Taylor Kim", persona: "Previous Champions", replyRate: 22.1, meetings: 9 },
];

const maxFunnelValue = funnelSteps[0].value;

export default function SequencesPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Marketing Performance</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Revenue focused overview of your campaigns
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="inline-flex items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">
            <Download className="h-4 w-4" />
            Export Report
          </button>
          <button className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors">
            <Plus className="h-4 w-4" />
            Create Sequence
          </button>
        </div>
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

      {/* Funnel Fallout + Negative Sentiment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Funnel Fallout */}
        <div className="bg-card rounded-xl border p-5">
          <h2 className="text-lg font-semibold text-foreground mb-4">Funnel Fallout</h2>
          <div className="space-y-4">
            {funnelSteps.map((step) => (
              <div key={step.label} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{step.label}</span>
                  <span className="text-sm text-muted-foreground">
                    {step.value.toLocaleString()}
                  </span>
                </div>
                <div className="h-6 w-full rounded-lg bg-muted overflow-hidden">
                  <div
                    className={cn("h-full rounded-lg transition-all", step.color)}
                    style={{ width: `${(step.value / maxFunnelValue) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Negative Sentiment */}
        <div className="bg-card rounded-xl border p-5">
          <div className="flex items-center gap-2 mb-4">
            <ThumbsDown className="h-5 w-5 text-red-400" />
            <h2 className="text-lg font-semibold text-foreground">Negative Sentiment</h2>
          </div>
          <div className="space-y-3">
            {negativeReplies.map((reply, i) => (
              <div
                key={i}
                className="rounded-lg border bg-red-500/5 border-red-500/20 p-3"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium text-foreground">{reply.from}</p>
                  <span className="text-xs text-muted-foreground">{reply.date}</span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {reply.preview}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sequence Leaderboard */}
      <div className="bg-card rounded-xl border">
        <div className="p-4 border-b flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-400" />
          <h2 className="text-lg font-semibold text-foreground">Sequence Leaderboard</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="px-4 py-3 font-medium text-muted-foreground">Sequence Name</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Owner</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Target Persona</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Reply Rate</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Meetings</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {sequences.map((seq) => (
                <tr
                  key={seq.id}
                  className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-foreground">{seq.name}</td>
                  <td className="px-4 py-3 text-foreground">{seq.owner}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-400">
                      {seq.persona}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "font-semibold",
                        seq.replyRate >= 15
                          ? "text-emerald-400"
                          : seq.replyRate >= 10
                          ? "text-amber-400"
                          : "text-red-400"
                      )}
                    >
                      {seq.replyRate}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-foreground font-medium">{seq.meetings}</td>
                  <td className="px-4 py-3">
                    <button className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
