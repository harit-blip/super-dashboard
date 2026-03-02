"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency, formatNumber } from "@/lib/utils";

interface TimeSeriesDataPoint {
  date: string;
  spend?: number;
  revenue?: number;
  conversions?: number;
  [key: string]: string | number | undefined;
}

interface MetricsChartProps {
  data: TimeSeriesDataPoint[];
}

const seriesConfig: Record<
  string,
  { color: string; gradientId: string; formatter: (v: number) => string }
> = {
  spend: {
    color: "#f97316",
    gradientId: "gradSpend",
    formatter: (v: number) => formatCurrency(v, "USD", true),
  },
  revenue: {
    color: "#6366f1",
    gradientId: "gradRevenue",
    formatter: (v: number) => formatCurrency(v, "USD", true),
  },
  conversions: {
    color: "#10b981",
    gradientId: "gradConversions",
    formatter: (v: number) => formatNumber(v),
  },
};

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{
    dataKey: string;
    value: number;
    color: string;
    name: string;
  }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-card border border-border rounded-lg shadow-xl p-3 min-w-[180px]">
      <p className="text-xs text-muted-foreground mb-2">
        {label
          ? new Date(label).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })
          : ""}
      </p>
      {payload.map((entry) => {
        const config = seriesConfig[entry.dataKey];
        return (
          <div
            key={entry.dataKey}
            className="flex items-center justify-between gap-4 py-0.5"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-xs text-muted-foreground capitalize">
                {entry.name}
              </span>
            </div>
            <span className="text-xs font-medium text-foreground">
              {config ? config.formatter(entry.value) : entry.value}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function MetricsChart({ data }: MetricsChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-80 text-muted-foreground text-sm">
        No data available for the selected period
      </div>
    );
  }

  // Detect which series are present in the data
  const availableSeries = Object.keys(seriesConfig).filter(
    (key) => data.some((d) => d[key] !== undefined && d[key] !== null)
  );

  return (
    <ResponsiveContainer width="100%" height={320}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <defs>
          {availableSeries.map((key) => {
            const config = seriesConfig[key];
            return (
              <linearGradient
                key={config.gradientId}
                id={config.gradientId}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor={config.color}
                  stopOpacity={0.3}
                />
                <stop
                  offset="95%"
                  stopColor={config.color}
                  stopOpacity={0}
                />
              </linearGradient>
            );
          })}
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="hsl(var(--border))"
          vertical={false}
        />
        <XAxis
          dataKey="date"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          tickFormatter={(val: string) => {
            const d = new Date(val);
            return d.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });
          }}
          interval="preserveStartEnd"
          minTickGap={40}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          tickFormatter={(val: number) =>
            val >= 1000 ? `${(val / 1000).toFixed(0)}k` : String(val)
          }
          width={50}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          verticalAlign="top"
          height={36}
          formatter={(value: string) => (
            <span className="text-xs text-muted-foreground capitalize">
              {value}
            </span>
          )}
        />
        {availableSeries.map((key) => {
          const config = seriesConfig[key];
          return (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              name={key}
              stroke={config.color}
              strokeWidth={2}
              fill={`url(#${config.gradientId})`}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
            />
          );
        })}
      </AreaChart>
    </ResponsiveContainer>
  );
}
