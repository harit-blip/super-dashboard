"use client";

import {
  Users,
  Handshake,
  DollarSign,
  CheckSquare,
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
} from "lucide-react";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import { SalesPipeline } from "@/components/dashboard/sales-pipeline";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { RecentActivities } from "@/components/dashboard/recent-activities";
import { UpcomingTasks } from "@/components/dashboard/upcoming-tasks";
import { DealSources } from "@/components/dashboard/deal-sources";
import { TopDealsTable } from "@/components/dashboard/top-deals-table";

interface KpiData {
  title: string;
  value: string;
  change: number;
  icon: typeof Users;
  iconColor: string;
  iconBg: string;
}

const kpiData: KpiData[] = [
  {
    title: "Total Contacts",
    value: "2,847",
    change: 12.5,
    icon: Users,
    iconColor: "text-blue-400",
    iconBg: "bg-blue-500/10",
  },
  {
    title: "Active Deals",
    value: "124",
    change: 8.3,
    icon: Handshake,
    iconColor: "text-purple-400",
    iconBg: "bg-purple-500/10",
  },
  {
    title: "Revenue Won",
    value: "$487.5K",
    change: 22.4,
    icon: DollarSign,
    iconColor: "text-emerald-400",
    iconBg: "bg-emerald-500/10",
  },
  {
    title: "Tasks Due",
    value: "18",
    change: -5.2,
    icon: CheckSquare,
    iconColor: "text-orange-400",
    iconBg: "bg-orange-500/10",
  },
  {
    title: "Win Rate",
    value: "34.2%",
    change: 3.1,
    icon: Target,
    iconColor: "text-pink-400",
    iconBg: "bg-pink-500/10",
  },
];

function KpiCard({ kpi }: { kpi: KpiData }) {
  const Icon = kpi.icon;
  const isPositive = kpi.change > 0;
  const isNeutral = kpi.change === 0;
  const changeColor = isNeutral
    ? "text-muted-foreground"
    : isPositive
      ? "text-emerald-500"
      : "text-red-500";
  const ChangeIcon = isNeutral ? Minus : isPositive ? TrendingUp : TrendingDown;

  return (
    <div className="kpi-card">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-medium text-muted-foreground">{kpi.title}</p>
        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", kpi.iconBg)}>
          <Icon className={cn("w-5 h-5", kpi.iconColor)} />
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
      <div className="flex items-center gap-1.5 mt-2">
        <ChangeIcon className={cn("w-3.5 h-3.5", changeColor)} />
        <span className={cn("text-sm font-medium", changeColor)}>
          {kpi.change >= 0 ? "+" : ""}
          {kpi.change.toFixed(1)}%
        </span>
        <span className="text-xs text-muted-foreground ml-1">vs last month</span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiData.map((kpi) => (
          <KpiCard key={kpi.title} kpi={kpi} />
        ))}
      </div>

      {/* Revenue Chart */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Revenue Overview
        </h2>
        <RevenueChart />
      </div>

      {/* Pipeline + Deal Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">
            Sales Pipeline
          </h2>
          <SalesPipeline />
        </div>

        <div className="bg-card rounded-xl border p-6">
          <h2 className="text-base font-semibold text-foreground mb-4">
            Deal Sources
          </h2>
          <DealSources />
        </div>
      </div>

      {/* Top Deals */}
      <div className="bg-card rounded-xl border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground">
            Top Deals
          </h2>
          <button className="text-sm text-brand-400 hover:text-brand-300 transition-colors">
            View All
          </button>
        </div>
        <TopDealsTable />
      </div>

      {/* Activities + Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-foreground">
              Recent Activities
            </h2>
            <button className="text-sm text-brand-400 hover:text-brand-300 transition-colors">
              View All
            </button>
          </div>
          <RecentActivities />
        </div>

        <div className="bg-card rounded-xl border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-foreground">
              Upcoming Tasks
            </h2>
            <button className="text-sm text-brand-400 hover:text-brand-300 transition-colors">
              View All
            </button>
          </div>
          <UpcomingTasks />
        </div>
      </div>
    </div>
  );
}
