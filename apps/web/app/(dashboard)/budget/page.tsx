"use client";

import { useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  ArrowUpDown,
} from "lucide-react";
import { cn, formatCurrency, formatPercentage } from "@/lib/utils";
import { useFilterStore } from "@/stores/filter-store";
import { api } from "@/lib/trpc";

interface BudgetOverview {
  totalBudget: number;
  totalSpend: number;
  remaining: number;
  pacing: number;
  daysRemaining: number;
  projectedSpend: number;
}

interface PlatformBudget {
  platform: string;
  label: string;
  budget: number;
  spend: number;
  pacing: number;
  status: "on_track" | "underpacing" | "overpacing";
  color: string;
}

const placeholderOverview: BudgetOverview = {
  totalBudget: 75000,
  totalSpend: 45230,
  remaining: 29770,
  pacing: 96.2,
  daysRemaining: 12,
  projectedSpend: 72800,
};

const placeholderPlatforms: PlatformBudget[] = [
  { platform: "meta", label: "Meta", budget: 35000, spend: 22450, pacing: 102.3, status: "overpacing", color: "#3b82f6" },
  { platform: "google", label: "Google", budget: 28000, spend: 15800, pacing: 89.7, status: "underpacing", color: "#10b981" },
  { platform: "tiktok", label: "TikTok", budget: 12000, spend: 6980, pacing: 92.8, status: "on_track", color: "#ec4899" },
];

const pacingData = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${i + 1}`,
  planned: (75000 / 30) * (i + 1),
  actual: i < 18 ? (75000 / 30) * (i + 1) * (0.9 + Math.random() * 0.2) : undefined,
}));

const allocationData = [
  { category: "Prospecting", meta: 12000, google: 8000, tiktok: 5000 },
  { category: "Retargeting", meta: 10000, google: 6000, tiktok: 3000 },
  { category: "Brand", meta: 8000, google: 10000, tiktok: 2000 },
  { category: "Shopping", meta: 5000, google: 4000, tiktok: 2000 },
];

const statusConfig = {
  on_track: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/10", label: "On Track" },
  underpacing: { icon: TrendingUp, color: "text-amber-400", bg: "bg-amber-500/10", label: "Underpacing" },
  overpacing: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10", label: "Overpacing" },
};

export default function BudgetPage() {
  const { dateRange, platforms } = useFilterStore();

  const budgetQuery = api.analytics.getBudget.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
    },
    {
      placeholderData: {
        overview: placeholderOverview,
        platforms: placeholderPlatforms,
      },
    }
  );

  const budgetData = budgetQuery.data as {
    overview?: BudgetOverview;
    platforms?: PlatformBudget[];
  } | undefined;

  const overview = budgetData?.overview ?? placeholderOverview;
  const platformBudgets = budgetData?.platforms ?? placeholderPlatforms;

  const spendPercentage = (overview.totalSpend / overview.totalBudget) * 100;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Budget Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-brand-400" />
            <span className="text-sm text-muted-foreground">Total Budget</span>
          </div>
          <p className="text-2xl font-bold text-foreground">
            {formatCurrency(overview.totalBudget, "USD", true)}
          </p>
          <div className="mt-3">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>{formatCurrency(overview.totalSpend, "USD", true)} spent</span>
              <span>{spendPercentage.toFixed(0)}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  spendPercentage > 95 ? "bg-red-500" : spendPercentage > 80 ? "bg-amber-500" : "bg-brand-500"
                )}
                style={{ width: `${Math.min(spendPercentage, 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <p className="text-sm text-muted-foreground">Remaining</p>
          <p className="text-2xl font-bold text-foreground mt-1">
            {formatCurrency(overview.remaining, "USD", true)}
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            {overview.daysRemaining} days remaining
          </p>
        </div>

        <div className="kpi-card">
          <p className="text-sm text-muted-foreground">Pacing</p>
          <p className={cn(
            "text-2xl font-bold mt-1",
            overview.pacing >= 95 && overview.pacing <= 105 ? "text-emerald-400" : overview.pacing > 105 ? "text-red-400" : "text-amber-400"
          )}>
            {overview.pacing.toFixed(1)}%
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            of planned daily spend
          </p>
        </div>

        <div className="kpi-card">
          <p className="text-sm text-muted-foreground">Projected EOM Spend</p>
          <p className="text-2xl font-bold text-foreground mt-1">
            {formatCurrency(overview.projectedSpend, "USD", true)}
          </p>
          <p className={cn(
            "text-sm mt-2",
            overview.projectedSpend <= overview.totalBudget ? "text-emerald-400" : "text-red-400"
          )}>
            {overview.projectedSpend <= overview.totalBudget ? "Under budget" : "Over budget"} by{" "}
            {formatCurrency(Math.abs(overview.totalBudget - overview.projectedSpend), "USD", true)}
          </p>
        </div>
      </div>

      {/* Pacing Chart */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">Budget Pacing</h2>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={pacingData}>
            <defs>
              <linearGradient id="gradActual" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              interval={4}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
              width={50}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value: number, name: string) => [formatCurrency(value), name === "planned" ? "Planned" : "Actual"]}
            />
            <ReferenceLine y={overview.totalBudget} stroke="hsl(var(--destructive))" strokeDasharray="5 5" label={{ value: "Budget Cap", position: "right", fontSize: 10 }} />
            <Area type="monotone" dataKey="planned" stroke="hsl(var(--muted-foreground))" strokeWidth={1.5} strokeDasharray="5 5" fill="none" dot={false} />
            <Area type="monotone" dataKey="actual" stroke="#6366f1" strokeWidth={2} fill="url(#gradActual)" dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Platform Budget Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Per-platform pacing */}
        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">Platform Pacing</h2>
          <div className="space-y-4">
            {platformBudgets.map((pb) => {
              const status = statusConfig[pb.status];
              const StatusIcon = status.icon;
              const pct = (pb.spend / pb.budget) * 100;
              return (
                <div key={pb.platform} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: pb.color }} />
                      <span className="text-sm font-medium text-foreground">{pb.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn("inline-flex items-center gap-1 text-xs font-medium", status.color)}>
                        <StatusIcon className="w-3 h-3" />
                        {status.label}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: pb.color }} />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{formatCurrency(pb.spend, "USD", true)} / {formatCurrency(pb.budget, "USD", true)}</span>
                    <span>{pb.pacing.toFixed(1)}% pacing</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Allocation by Category */}
        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">Budget by Category</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={allocationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="category"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
                width={45}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(value: number) => formatCurrency(value)}
              />
              <Bar dataKey="meta" name="Meta" fill="#3b82f6" radius={[4, 4, 0, 0]} stackId="stack" />
              <Bar dataKey="google" name="Google" fill="#10b981" radius={[0, 0, 0, 0]} stackId="stack" />
              <Bar dataKey="tiktok" name="TikTok" fill="#ec4899" radius={[4, 4, 0, 0]} stackId="stack" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
