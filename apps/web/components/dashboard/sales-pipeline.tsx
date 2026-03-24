"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { formatCurrency } from "@/lib/utils";

interface PipelineStage {
  stage: string;
  count: number;
  value: number;
  color: string;
}

const pipelineData: PipelineStage[] = [
  { stage: "Lead", count: 45, value: 234500, color: "#8b5cf6" },
  { stage: "Qualified", count: 32, value: 189000, color: "#6366f1" },
  { stage: "Proposal", count: 18, value: 156000, color: "#3b82f6" },
  { stage: "Negotiation", count: 12, value: 98000, color: "#0ea5e9" },
  { stage: "Closed Won", count: 8, value: 67500, color: "#10b981" },
  { stage: "Closed Lost", count: 5, value: 42000, color: "#ef4444" },
];

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: PipelineStage }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-card border border-border rounded-lg shadow-xl p-3">
      <p className="text-sm font-medium text-foreground mb-1">{label}</p>
      <p className="text-xs text-muted-foreground">
        Deals: {item.count}
      </p>
      <p className="text-xs text-muted-foreground">
        Value: {formatCurrency(item.value)}
      </p>
    </div>
  );
}

export function SalesPipeline() {
  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={pipelineData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(var(--border))"
            vertical={false}
          />
          <XAxis
            dataKey="stage"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            width={40}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={40}>
            {pipelineData.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Stage summary */}
      <div className="grid grid-cols-3 gap-2">
        {pipelineData.slice(0, 3).map((stage) => (
          <div key={stage.stage} className="text-center">
            <div
              className="w-2 h-2 rounded-full mx-auto mb-1"
              style={{ backgroundColor: stage.color }}
            />
            <p className="text-xs text-muted-foreground">{stage.stage}</p>
            <p className="text-sm font-semibold text-foreground">{stage.count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
