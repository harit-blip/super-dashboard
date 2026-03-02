"use client";

import { KpiCard } from "@/components/dashboard/kpi-card";
import { MetricsChart } from "@/components/dashboard/metrics-chart";
import { PlatformBreakdown } from "@/components/dashboard/platform-breakdown";
import { TopCampaignsTable } from "@/components/dashboard/top-campaigns-table";
import { useFilterStore } from "@/stores/filter-store";
import { api } from "@/lib/trpc";

// Skeleton loader component
function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse bg-muted rounded-lg ${className ?? ""}`}
    />
  );
}

function KpiSkeleton() {
  return (
    <div className="kpi-card space-y-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-3 w-20" />
    </div>
  );
}

export default function DashboardPage() {
  const { dateRange, platforms } = useFilterStore();

  // tRPC queries for dashboard data
  const kpiQuery = api.analytics.getKPIs.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
    },
    {
      placeholderData: {
        spend: 45230.5,
        revenue: 156890.75,
        roas: 3.47,
        conversions: 2847,
        cpa: 15.89,
        spendChange: 12.3,
        revenueChange: 18.7,
        roasChange: 5.4,
        conversionsChange: 22.1,
        cpaChange: -8.2,
      },
    }
  );

  const timeseriesQuery = api.analytics.getTimeSeries.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
      metrics: ["spend", "revenue", "conversions"],
    },
    {
      placeholderData: generatePlaceholderTimeseries(),
    }
  );

  const platformQuery = api.analytics.getPlatformBreakdown.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
    },
    {
      placeholderData: [
        {
          platform: "meta",
          spend: 22450,
          revenue: 78900,
          roas: 3.52,
          conversions: 1423,
          color: "#3b82f6",
        },
        {
          platform: "google",
          spend: 15800,
          revenue: 52300,
          roas: 3.31,
          conversions: 982,
          color: "#10b981",
        },
        {
          platform: "tiktok",
          spend: 6980,
          revenue: 25690,
          roas: 3.68,
          conversions: 442,
          color: "#ec4899",
        },
      ],
    }
  );

  const campaignsQuery = api.analytics.getTopCampaigns.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
      limit: 10,
    },
    {
      placeholderData: generatePlaceholderCampaigns(),
    }
  );

  const kpi = kpiQuery.data;
  const isLoading =
    kpiQuery.isLoading ||
    timeseriesQuery.isLoading ||
    platformQuery.isLoading ||
    campaignsQuery.isLoading;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {isLoading && !kpi ? (
          Array.from({ length: 5 }).map((_, i) => <KpiSkeleton key={i} />)
        ) : (
          <>
            <KpiCard
              title="Total Spend"
              value={kpi?.spend ?? 0}
              change={kpi?.spendChange ?? 0}
              format="currency"
            />
            <KpiCard
              title="Revenue"
              value={kpi?.revenue ?? 0}
              change={kpi?.revenueChange ?? 0}
              format="currency"
            />
            <KpiCard
              title="ROAS"
              value={kpi?.roas ?? 0}
              change={kpi?.roasChange ?? 0}
              format="roas"
            />
            <KpiCard
              title="Conversions"
              value={kpi?.conversions ?? 0}
              change={kpi?.conversionsChange ?? 0}
              format="number"
            />
            <KpiCard
              title="CPA"
              value={kpi?.cpa ?? 0}
              change={kpi?.cpaChange ?? 0}
              format="currency"
              invertChange
            />
          </>
        )}
      </div>

      {/* Metrics Chart */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Performance Over Time
        </h2>
        {isLoading && !timeseriesQuery.data ? (
          <Skeleton className="h-80 w-full" />
        ) : (
          <MetricsChart data={timeseriesQuery.data ?? []} />
        )}
      </div>

      {/* Platform Breakdown + Top Campaigns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">
            Platform Breakdown
          </h2>
          {isLoading && !platformQuery.data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <PlatformBreakdown data={platformQuery.data ?? []} />
          )}
        </div>

        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">
            Top Campaigns
          </h2>
          {isLoading && !campaignsQuery.data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <TopCampaignsTable data={campaignsQuery.data ?? []} />
          )}
        </div>
      </div>
    </div>
  );
}

function generatePlaceholderTimeseries() {
  const data = [];
  const now = new Date();
  for (let i = 30; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toISOString().split("T")[0],
      spend: 1200 + Math.random() * 800,
      revenue: 4000 + Math.random() * 2000,
      conversions: 70 + Math.floor(Math.random() * 40),
    });
  }
  return data;
}

function generatePlaceholderCampaigns() {
  return [
    { id: "1", name: "Summer Sale - Lookalike", platform: "meta", spend: 5420, revenue: 21680, roas: 4.0, conversions: 342, cpa: 15.85 },
    { id: "2", name: "Brand Search - Exact", platform: "google", spend: 3210, revenue: 14445, roas: 4.5, conversions: 289, cpa: 11.11 },
    { id: "3", name: "Retargeting - Cart Abandoners", platform: "meta", spend: 2890, revenue: 10404, roas: 3.6, conversions: 198, cpa: 14.6 },
    { id: "4", name: "Product Showcase - Gen Z", platform: "tiktok", spend: 2450, revenue: 9800, roas: 4.0, conversions: 176, cpa: 13.92 },
    { id: "5", name: "Performance Max - All Products", platform: "google", spend: 4100, revenue: 13530, roas: 3.3, conversions: 267, cpa: 15.36 },
  ];
}
