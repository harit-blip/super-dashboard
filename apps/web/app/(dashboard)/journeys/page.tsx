"use client";

import { Route, ArrowRight, Users, Clock, Target, TrendingUp } from "lucide-react";
import { cn, formatNumber, formatCurrency, formatROAS } from "@/lib/utils";
import { useFilterStore } from "@/stores/filter-store";
import { api } from "@/lib/trpc";

interface JourneyStat {
  label: string;
  value: string;
  change: number;
  icon: React.ElementType;
}

interface JourneyPath {
  id: string;
  steps: string[];
  conversions: number;
  revenue: number;
  avgTime: string;
  conversionRate: number;
}

const placeholderStats: JourneyStat[] = [
  { label: "Avg. Touchpoints", value: "4.2", change: -5.3, icon: Route },
  { label: "Unique Journeys", value: "12,847", change: 14.2, icon: Users },
  { label: "Avg. Time to Convert", value: "6.3 days", change: -12.1, icon: Clock },
  { label: "Conversion Rate", value: "3.8%", change: 8.4, icon: Target },
];

const placeholderPaths: JourneyPath[] = [
  {
    id: "1",
    steps: ["Google Search", "Meta Retarget", "Direct"],
    conversions: 1247,
    revenue: 89784,
    avgTime: "3.2 days",
    conversionRate: 12.4,
  },
  {
    id: "2",
    steps: ["TikTok Video", "Google Search", "Meta Retarget", "Direct"],
    conversions: 892,
    revenue: 62440,
    avgTime: "5.1 days",
    conversionRate: 8.7,
  },
  {
    id: "3",
    steps: ["Meta Prospecting", "Google Search", "Direct"],
    conversions: 756,
    revenue: 52920,
    avgTime: "4.8 days",
    conversionRate: 7.2,
  },
  {
    id: "4",
    steps: ["Google Shopping", "Direct"],
    conversions: 634,
    revenue: 44380,
    avgTime: "1.4 days",
    conversionRate: 15.8,
  },
  {
    id: "5",
    steps: ["Meta Lookalike", "TikTok Retarget", "Google Brand", "Direct"],
    conversions: 521,
    revenue: 41680,
    avgTime: "7.2 days",
    conversionRate: 5.9,
  },
];

const stepColors: Record<string, string> = {
  "Google Search": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Google Shopping": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Google Brand": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  "Meta Retarget": "bg-blue-500/20 text-blue-400 border-blue-500/30",
  "Meta Prospecting": "bg-blue-500/20 text-blue-400 border-blue-500/30",
  "Meta Lookalike": "bg-blue-500/20 text-blue-400 border-blue-500/30",
  "TikTok Video": "bg-pink-500/20 text-pink-400 border-pink-500/30",
  "TikTok Retarget": "bg-pink-500/20 text-pink-400 border-pink-500/30",
  Direct: "bg-amber-500/20 text-amber-400 border-amber-500/30",
};

export default function JourneysPage() {
  const { dateRange, platforms } = useFilterStore();

  const journeysQuery = api.analytics.getJourneys.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
    },
    {
      placeholderData: {
        stats: placeholderStats,
        paths: placeholderPaths,
      },
    }
  );

  const stats = (journeysQuery.data as { stats?: JourneyStat[] })?.stats ?? placeholderStats;
  const paths = (journeysQuery.data as { paths?: JourneyPath[] })?.paths ?? placeholderPaths;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Journey Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const isPositive = stat.change > 0;
          return (
            <div key={stat.label} className="kpi-card">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-2 rounded-lg bg-brand-600/10">
                  <Icon className="w-4 h-4 text-brand-400" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
              <p className={cn("text-sm mt-1", isPositive ? "text-emerald-400" : "text-red-400")}>
                {isPositive ? "+" : ""}{stat.change.toFixed(1)}%
              </p>
            </div>
          );
        })}
      </div>

      {/* Sankey Diagram Placeholder */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">Journey Flow</h2>
        <div className="flex items-center justify-center h-64 border border-dashed border-border rounded-lg bg-muted/30">
          <div className="text-center">
            <Route className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-sm font-medium text-muted-foreground">Sankey Diagram</p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              Interactive journey flow visualization coming soon.
              <br />
              Visualize how users move between touchpoints.
            </p>
          </div>
        </div>
      </div>

      {/* Top Conversion Paths */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Top Conversion Paths
        </h2>
        <div className="space-y-3">
          {paths.map((path, index) => (
            <div
              key={path.id}
              className="flex flex-col lg:flex-row lg:items-center gap-4 p-4 rounded-lg border border-border/50 hover:border-border hover:bg-accent/20 transition-all"
            >
              {/* Rank */}
              <div className="flex items-center gap-3 lg:w-8">
                <span className="text-lg font-bold text-muted-foreground">
                  #{index + 1}
                </span>
              </div>

              {/* Path Steps */}
              <div className="flex-1 flex items-center gap-1 flex-wrap">
                {path.steps.map((step, stepIndex) => (
                  <div key={stepIndex} className="flex items-center gap-1">
                    <span
                      className={cn(
                        "inline-flex px-2.5 py-1 rounded-md text-xs font-medium border",
                        stepColors[step] ?? "bg-muted text-muted-foreground border-border"
                      )}
                    >
                      {step}
                    </span>
                    {stepIndex < path.steps.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/50 flex-shrink-0" />
                    )}
                  </div>
                ))}
              </div>

              {/* Metrics */}
              <div className="flex items-center gap-6 text-sm">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Conv.</p>
                  <p className="font-medium text-foreground">{formatNumber(path.conversions)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Revenue</p>
                  <p className="font-medium text-foreground">{formatCurrency(path.revenue, "USD", true)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Avg Time</p>
                  <p className="font-medium text-foreground">{path.avgTime}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Conv. Rate</p>
                  <p className="font-medium text-emerald-400">{path.conversionRate}%</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
