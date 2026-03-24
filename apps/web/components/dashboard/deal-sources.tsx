"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/utils";

interface DealSource {
  source: string;
  deals: number;
  value: number;
  color: string;
}

const dealSources: DealSource[] = [
  { source: "Website", deals: 38, value: 186000, color: "#6366f1" },
  { source: "Referral", deals: 24, value: 145000, color: "#10b981" },
  { source: "LinkedIn", deals: 18, value: 92000, color: "#3b82f6" },
  { source: "Cold Outreach", deals: 15, value: 78000, color: "#f97316" },
  { source: "Events", deals: 10, value: 54000, color: "#ec4899" },
  { source: "Other", deals: 7, value: 32000, color: "#8b5cf6" },
];

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    payload: DealSource;
  }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-card border border-border rounded-lg shadow-xl p-3">
      <p className="text-sm font-medium text-foreground mb-1">{item.source}</p>
      <p className="text-xs text-muted-foreground">Deals: {item.deals}</p>
      <p className="text-xs text-muted-foreground">
        Value: {formatCurrency(item.value)}
      </p>
    </div>
  );
}

export function DealSources() {
  const totalDeals = dealSources.reduce((sum, d) => sum + d.deals, 0);

  return (
    <div className="space-y-4">
      {/* Donut Chart */}
      <div className="flex justify-center">
        <ResponsiveContainer width={200} height={200}>
          <PieChart>
            <Pie
              data={dealSources}
              dataKey="deals"
              nameKey="source"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
              strokeWidth={0}
            >
              {dealSources.map((entry, index) => (
                <Cell key={index} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Source list */}
      <div className="space-y-2">
        {dealSources.map((source) => (
          <div
            key={source.source}
            className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-accent/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: source.color }}
              />
              <span className="text-sm text-foreground">{source.source}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-foreground font-medium">
                {source.deals}
              </span>
              <span className="text-xs text-muted-foreground w-10 text-right">
                {((source.deals / totalDeals) * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
