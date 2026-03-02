"use client";

import { useState, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import { cn, formatCurrency, formatPercentage } from "@/lib/utils";
import { useFilterStore } from "@/stores/filter-store";
import { api } from "@/lib/trpc";

type AttributionModel =
  | "last_click"
  | "first_click"
  | "linear"
  | "time_decay"
  | "position_based"
  | "data_driven";

const models: { id: AttributionModel; label: string; description: string }[] = [
  { id: "last_click", label: "Last Click", description: "100% credit to the last touchpoint" },
  { id: "first_click", label: "First Click", description: "100% credit to the first touchpoint" },
  { id: "linear", label: "Linear", description: "Equal credit to all touchpoints" },
  { id: "time_decay", label: "Time Decay", description: "More credit to recent touchpoints" },
  { id: "position_based", label: "Position Based", description: "40/20/40 split across touchpoints" },
  { id: "data_driven", label: "Data-Driven", description: "ML-based credit allocation" },
];

interface AttributionRow {
  channel: string;
  platform: string;
  conversions: number;
  revenue: number;
  spend: number;
  roas: number;
  creditShare: number;
}

const placeholderData: AttributionRow[] = [
  { channel: "Paid Search - Brand", platform: "google", conversions: 842, revenue: 67360, spend: 12400, roas: 5.43, creditShare: 28.5 },
  { channel: "Paid Social - Prospecting", platform: "meta", conversions: 634, revenue: 44380, spend: 14200, roas: 3.13, creditShare: 21.4 },
  { channel: "Paid Social - Retargeting", platform: "meta", conversions: 521, revenue: 39075, spend: 8300, roas: 4.71, creditShare: 17.6 },
  { channel: "Paid Search - Non-Brand", platform: "google", conversions: 398, revenue: 27860, spend: 9800, roas: 2.84, creditShare: 13.5 },
  { channel: "Video - Awareness", platform: "tiktok", conversions: 312, revenue: 21840, spend: 6500, roas: 3.36, creditShare: 10.6 },
  { channel: "Shopping - Product", platform: "google", conversions: 248, revenue: 19840, spend: 5100, roas: 3.89, creditShare: 8.4 },
];

const comparisonData = models.map((m) => ({
  model: m.label,
  "Paid Search": 35 + Math.random() * 15,
  "Paid Social": 25 + Math.random() * 15,
  Video: 8 + Math.random() * 10,
  Shopping: 5 + Math.random() * 8,
}));

const columnHelper = createColumnHelper<AttributionRow>();

export default function AttributionPage() {
  const [activeModel, setActiveModel] = useState<AttributionModel>("data_driven");
  const [sorting, setSorting] = useState<SortingState>([{ id: "revenue", desc: true }]);
  const { dateRange, platforms } = useFilterStore();

  const attributionQuery = api.analytics.getAttribution.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
      model: activeModel,
    },
    { placeholderData }
  );

  const data = attributionQuery.data ?? placeholderData;

  const columns = useMemo(
    () => [
      columnHelper.accessor("channel", {
        header: "Channel",
        cell: (info) => (
          <span className="text-sm font-medium text-foreground">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor("platform", {
        header: "Platform",
        cell: (info) => {
          const p = info.getValue();
          const colors: Record<string, string> = {
            meta: "bg-blue-500/10 text-blue-400",
            google: "bg-emerald-500/10 text-emerald-400",
            tiktok: "bg-pink-500/10 text-pink-400",
          };
          const labels: Record<string, string> = { meta: "Meta", google: "Google", tiktok: "TikTok" };
          return (
            <span className={cn("inline-flex px-2 py-0.5 rounded-full text-xs font-medium", colors[p])}>
              {labels[p] ?? p}
            </span>
          );
        },
      }),
      columnHelper.accessor("conversions", {
        header: "Conversions",
        cell: (info) => <span className="text-sm text-foreground">{info.getValue().toLocaleString()}</span>,
      }),
      columnHelper.accessor("revenue", {
        header: "Revenue",
        cell: (info) => <span className="text-sm text-foreground">{formatCurrency(info.getValue(), "USD", true)}</span>,
      }),
      columnHelper.accessor("spend", {
        header: "Spend",
        cell: (info) => <span className="text-sm text-foreground">{formatCurrency(info.getValue(), "USD", true)}</span>,
      }),
      columnHelper.accessor("roas", {
        header: "ROAS",
        cell: (info) => (
          <span className={cn("text-sm font-medium", info.getValue() >= 3 ? "text-emerald-400" : info.getValue() >= 2 ? "text-yellow-400" : "text-red-400")}>
            {info.getValue().toFixed(2)}x
          </span>
        ),
      }),
      columnHelper.accessor("creditShare", {
        header: "Credit Share",
        cell: (info) => (
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden max-w-[80px]">
              <div className="h-full bg-brand-500 rounded-full" style={{ width: `${info.getValue()}%` }} />
            </div>
            <span className="text-xs text-muted-foreground">{info.getValue().toFixed(1)}%</span>
          </div>
        ),
      }),
    ],
    []
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Model Selector Tabs */}
      <div className="bg-card rounded-xl border p-4">
        <h2 className="text-sm font-medium text-muted-foreground mb-3">Attribution Model</h2>
        <div className="flex flex-wrap gap-2">
          {models.map((model) => (
            <button
              key={model.id}
              onClick={() => setActiveModel(model.id)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                activeModel === model.id
                  ? "bg-brand-600 text-white"
                  : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"
              )}
              title={model.description}
            >
              {model.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          {models.find((m) => m.id === activeModel)?.description}
        </p>
      </div>

      {/* Attribution Results Table */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Attribution Results
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="border-b border-border">
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="text-left text-xs font-medium text-muted-foreground px-3 py-2">
                      {header.isPlaceholder ? null : (
                        <button
                          className="flex items-center gap-1 hover:text-foreground transition-colors"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Model Comparison Chart */}
      <div className="bg-card rounded-xl border p-6">
        <h2 className="text-base font-semibold text-foreground mb-4">
          Model Comparison
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={comparisonData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="model"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickFormatter={(v: number) => `${v.toFixed(0)}%`}
              width={45}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
              formatter={(value: number) => `${value.toFixed(1)}%`}
            />
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar dataKey="Paid Search" fill="#6366f1" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Paid Social" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Video" fill="#ec4899" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Shopping" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
