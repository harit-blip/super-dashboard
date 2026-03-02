"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency, formatROAS } from "@/lib/utils";

interface PlatformData {
  platform: string;
  spend: number;
  revenue: number;
  roas: number;
  conversions: number;
  color: string;
}

interface PlatformBreakdownProps {
  data: PlatformData[];
}

const platformLabels: Record<string, string> = {
  meta: "Meta",
  google: "Google",
  tiktok: "TikTok",
};

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload: PlatformData;
  }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-card border border-border rounded-lg shadow-xl p-3">
      <p className="text-sm font-medium text-foreground mb-1">
        {platformLabels[item.platform] ?? item.platform}
      </p>
      <p className="text-xs text-muted-foreground">
        Spend: {formatCurrency(item.spend)}
      </p>
      <p className="text-xs text-muted-foreground">
        Revenue: {formatCurrency(item.revenue)}
      </p>
      <p className="text-xs text-muted-foreground">
        ROAS: {formatROAS(item.roas)}
      </p>
    </div>
  );
}

export function PlatformBreakdown({ data }: PlatformBreakdownProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No platform data available
      </div>
    );
  }

  const totalSpend = data.reduce((sum, d) => sum + d.spend, 0);

  return (
    <div className="space-y-4">
      {/* Donut Chart */}
      <div className="flex justify-center">
        <ResponsiveContainer width={200} height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="spend"
              nameKey="platform"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
              strokeWidth={0}
            >
              {data.map((entry, index) => (
                <Cell key={index} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Summary Table */}
      <div className="space-y-2">
        <div className="grid grid-cols-4 text-xs text-muted-foreground px-2 pb-1 border-b border-border">
          <span>Platform</span>
          <span className="text-right">Spend</span>
          <span className="text-right">Revenue</span>
          <span className="text-right">ROAS</span>
        </div>
        {data.map((item) => (
          <div
            key={item.platform}
            className="grid grid-cols-4 items-center px-2 py-1.5 rounded-lg hover:bg-accent/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm text-foreground">
                {platformLabels[item.platform] ?? item.platform}
              </span>
            </div>
            <div className="text-right">
              <span className="text-sm text-foreground">
                {formatCurrency(item.spend, "USD", true)}
              </span>
              <span className="block text-xs text-muted-foreground">
                {totalSpend > 0
                  ? `${((item.spend / totalSpend) * 100).toFixed(0)}%`
                  : "0%"}
              </span>
            </div>
            <span className="text-sm text-foreground text-right">
              {formatCurrency(item.revenue, "USD", true)}
            </span>
            <span className="text-sm text-foreground text-right font-medium">
              {formatROAS(item.roas)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
