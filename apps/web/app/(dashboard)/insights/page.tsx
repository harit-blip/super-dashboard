"use client";

import { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Brain,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Lightbulb,
  Zap,
  Target,
  ChevronRight,
  Clock,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { useFilterStore } from "@/stores/filter-store";
import { api } from "@/lib/trpc";

interface Anomaly {
  id: string;
  type: "warning" | "positive" | "info";
  title: string;
  description: string;
  metric: string;
  change: number;
  timestamp: string;
}

interface Recommendation {
  id: string;
  priority: "high" | "medium" | "low";
  title: string;
  description: string;
  impact: string;
  action: string;
  category: string;
}

const placeholderAnomalies: Anomaly[] = [
  { id: "1", type: "warning", title: "CPA Spike on Meta Retargeting", description: "CPA increased by 45% in the last 24 hours for Meta retargeting campaigns. Audience fatigue detected.", metric: "CPA", change: 45, timestamp: "2h ago" },
  { id: "2", type: "positive", title: "TikTok ROAS Breakthrough", description: "TikTok campaigns achieved 4.2x ROAS, a 30-day high. UGC creatives driving exceptional performance.", metric: "ROAS", change: 35, timestamp: "5h ago" },
  { id: "3", type: "warning", title: "Google Shopping CTR Decline", description: "Click-through rate for Shopping campaigns dropped 18% week-over-week. Product feed quality check recommended.", metric: "CTR", change: -18, timestamp: "8h ago" },
  { id: "4", type: "info", title: "Conversion Pattern Shift", description: "Weekend conversions now account for 38% of total, up from 25%. Consider adjusting day-parting strategy.", metric: "Conversions", change: 52, timestamp: "1d ago" },
];

const placeholderRecommendations: Recommendation[] = [
  { id: "1", priority: "high", title: "Reallocate Meta Budget to TikTok", description: "TikTok is delivering 28% better ROAS than Meta for the 18-34 demo. Shifting $5K/week could yield an estimated $4.2K in additional revenue.", impact: "+$4.2K/week", action: "Adjust Budget", category: "Budget" },
  { id: "2", priority: "high", title: "Refresh Meta Retargeting Creatives", description: "Top 3 retargeting creatives have been running for 45+ days with declining CTR. New creative assets needed to combat ad fatigue.", impact: "+15% CTR", action: "Update Creatives", category: "Creative" },
  { id: "3", priority: "medium", title: "Expand Google Non-Brand Keywords", description: "Analysis shows 12 high-intent keywords with low competition that align with your top-converting products.", impact: "+120 Conv/mo", action: "Review Keywords", category: "Targeting" },
  { id: "4", priority: "low", title: "Enable Offline Conversion Tracking", description: "32% of your customers convert offline within 7 days. Connecting offline data would improve attribution accuracy.", impact: "+32% Data", action: "Setup Tracking", category: "Data" },
];

const forecastData = Array.from({ length: 14 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() + i);
  const isActual = i < 3;
  return {
    date: date.toISOString().split("T")[0],
    actual: isActual ? 4500 + Math.random() * 1500 : undefined,
    forecast: 4800 + Math.random() * 1200 + i * 50,
    upper: 5500 + Math.random() * 1000 + i * 80,
    lower: 4000 + Math.random() * 800 + i * 20,
  };
});

const priorityConfig = {
  high: { color: "text-red-400", bg: "bg-red-500/10", border: "border-red-500/20" },
  medium: { color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20" },
  low: { color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
};

const anomalyIcons = {
  warning: AlertTriangle,
  positive: TrendingUp,
  info: Lightbulb,
};

const anomalyColors = {
  warning: "text-amber-400 bg-amber-500/10",
  positive: "text-emerald-400 bg-emerald-500/10",
  info: "text-blue-400 bg-blue-500/10",
};

export default function InsightsPage() {
  const { dateRange, platforms } = useFilterStore();

  const insightsQuery = api.analytics.getInsights.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
    },
    {
      placeholderData: {
        summary: {
          totalInsights: 8,
          criticalAlerts: 2,
          opportunities: 4,
          estimatedImpact: 18400,
        },
        anomalies: placeholderAnomalies,
        recommendations: placeholderRecommendations,
      },
    }
  );

  const insightsData = insightsQuery.data as {
    summary?: { totalInsights: number; criticalAlerts: number; opportunities: number; estimatedImpact: number };
    anomalies?: Anomaly[];
    recommendations?: Recommendation[];
  } | undefined;

  const summary = insightsData?.summary ?? {
    totalInsights: 8,
    criticalAlerts: 2,
    opportunities: 4,
    estimatedImpact: 18400,
  };

  const anomalies = insightsData?.anomalies ?? placeholderAnomalies;
  const recommendations = insightsData?.recommendations ?? placeholderRecommendations;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* AI Summary Card */}
      <div className="bg-gradient-to-r from-brand-600/20 via-purple-600/10 to-pink-600/10 rounded-xl border border-brand-500/20 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-brand-600/20">
            <Brain className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">AI Insights Summary</h2>
            <p className="text-xs text-muted-foreground">Powered by machine learning analysis of your marketing data</p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-card/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Total Insights</p>
            <p className="text-xl font-bold text-foreground">{summary.totalInsights}</p>
          </div>
          <div className="bg-card/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Critical Alerts</p>
            <p className="text-xl font-bold text-red-400">{summary.criticalAlerts}</p>
          </div>
          <div className="bg-card/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Opportunities</p>
            <p className="text-xl font-bold text-emerald-400">{summary.opportunities}</p>
          </div>
          <div className="bg-card/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">Est. Impact</p>
            <p className="text-xl font-bold text-brand-400">{formatCurrency(summary.estimatedImpact, "USD", true)}/mo</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Anomaly Feed */}
        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            Anomaly Detection
          </h2>
          <div className="space-y-3">
            {anomalies.map((anomaly) => {
              const Icon = anomalyIcons[anomaly.type];
              const colors = anomalyColors[anomaly.type];
              return (
                <div key={anomaly.id} className="flex gap-3 p-3 rounded-lg border border-border/50 hover:border-border hover:bg-accent/20 transition-all cursor-pointer">
                  <div className={cn("p-2 rounded-lg h-fit", colors)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-foreground truncate">{anomaly.title}</h3>
                      <span className="text-xs text-muted-foreground flex items-center gap-1 flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {anomaly.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{anomaly.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs font-medium text-muted-foreground">{anomaly.metric}</span>
                      <span className={cn("text-xs font-medium", anomaly.change > 0 ? "text-emerald-400" : "text-red-400")}>
                        {anomaly.change > 0 ? "+" : ""}{anomaly.change}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Forecast Chart */}
        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand-400" />
            Revenue Forecast (14-Day)
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={forecastData}>
              <defs>
                <linearGradient id="gradForecast" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradConfidence" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v: string) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                interval="preserveStartEnd"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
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
                formatter={(value: number, name: string) => [formatCurrency(value), name]}
              />
              <Area type="monotone" dataKey="upper" stroke="none" fill="url(#gradConfidence)" />
              <Area type="monotone" dataKey="lower" stroke="none" fill="transparent" />
              <Area type="monotone" dataKey="forecast" stroke="#6366f1" strokeWidth={2} strokeDasharray="5 5" fill="url(#gradForecast)" dot={false} />
              <Area type="monotone" dataKey="actual" stroke="#10b981" strokeWidth={2} fill="none" dot={{ r: 3, fill: "#10b981" }} />
            </AreaChart>
          </ResponsiveContainer>
          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 bg-emerald-500 rounded" />
              Actual
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-0.5 bg-brand-500 rounded border-dashed" style={{ borderTop: "2px dashed #6366f1", height: 0 }} />
              Forecast
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 bg-brand-500/10 rounded" />
              Confidence Interval
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-brand-400" />
          Recommendations
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {recommendations.map((rec) => {
            const config = priorityConfig[rec.priority];
            return (
              <div key={rec.id} className={cn("rounded-lg border p-4 transition-all hover:shadow-md", config.border, "hover:bg-accent/10")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={cn("inline-flex px-2 py-0.5 rounded text-xs font-medium capitalize", config.bg, config.color)}>
                        {rec.priority}
                      </span>
                      <span className="text-xs text-muted-foreground">{rec.category}</span>
                    </div>
                    <h3 className="text-sm font-medium text-foreground">{rec.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{rec.description}</p>
                    <div className="flex items-center gap-3 mt-3">
                      <span className="text-xs font-medium text-emerald-400">Impact: {rec.impact}</span>
                      <button className="inline-flex items-center gap-1 text-xs font-medium text-brand-400 hover:text-brand-300 transition-colors">
                        {rec.action}
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
