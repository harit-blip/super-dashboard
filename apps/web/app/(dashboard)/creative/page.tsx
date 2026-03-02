"use client";

import { useState, useMemo } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  List,
  Image as ImageIcon,
  Eye,
  MousePointer,
} from "lucide-react";
import { cn, formatCurrency, formatNumber, formatROAS } from "@/lib/utils";
import { useFilterStore } from "@/stores/filter-store";
import { api } from "@/lib/trpc";

interface Creative {
  id: string;
  name: string;
  platform: string;
  thumbnailUrl: string | null;
  format: string;
  impressions: number;
  clicks: number;
  ctr: number;
  spend: number;
  revenue: number;
  roas: number;
  conversions: number;
}

const placeholderCreatives: Creative[] = [
  { id: "1", name: "Summer Collection - Lifestyle Shot", platform: "meta", thumbnailUrl: null, format: "Image", impressions: 245000, clicks: 8575, ctr: 3.5, spend: 4200, revenue: 18900, roas: 4.5, conversions: 189 },
  { id: "2", name: "Product Showcase - Carousel", platform: "meta", thumbnailUrl: null, format: "Carousel", impressions: 189000, clicks: 6426, ctr: 3.4, spend: 3500, revenue: 14000, roas: 4.0, conversions: 156 },
  { id: "3", name: "Brand Story - 15s Video", platform: "tiktok", thumbnailUrl: null, format: "Video", impressions: 520000, clicks: 15600, ctr: 3.0, spend: 5800, revenue: 20300, roas: 3.5, conversions: 232 },
  { id: "4", name: "Flash Sale - Dynamic", platform: "google", thumbnailUrl: null, format: "Responsive", impressions: 312000, clicks: 9360, ctr: 3.0, spend: 2900, revenue: 13050, roas: 4.5, conversions: 145 },
  { id: "5", name: "UGC Testimonial - Story", platform: "meta", thumbnailUrl: null, format: "Video", impressions: 156000, clicks: 5460, ctr: 3.5, spend: 2100, revenue: 9450, roas: 4.5, conversions: 105 },
  { id: "6", name: "Trending Dance - Product Plug", platform: "tiktok", thumbnailUrl: null, format: "Video", impressions: 890000, clicks: 22250, ctr: 2.5, spend: 4500, revenue: 13500, roas: 3.0, conversions: 198 },
  { id: "7", name: "Before & After - Split Test A", platform: "meta", thumbnailUrl: null, format: "Image", impressions: 98000, clicks: 3920, ctr: 4.0, spend: 1800, revenue: 9000, roas: 5.0, conversions: 90 },
  { id: "8", name: "Product Demo - Search Ad", platform: "google", thumbnailUrl: null, format: "Responsive", impressions: 450000, clicks: 18000, ctr: 4.0, spend: 6200, revenue: 24800, roas: 4.0, conversions: 248 },
];

const platformColors: Record<string, string> = {
  meta: "bg-blue-500/10 text-blue-400",
  google: "bg-emerald-500/10 text-emerald-400",
  tiktok: "bg-pink-500/10 text-pink-400",
};

const platformLabels: Record<string, string> = { meta: "Meta", google: "Google", tiktok: "TikTok" };

const columnHelper = createColumnHelper<Creative>();

export default function CreativePage() {
  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [sorting, setSorting] = useState<SortingState>([{ id: "roas", desc: true }]);
  const { dateRange, platforms } = useFilterStore();

  const creativesQuery = api.analytics.getCreatives.useQuery(
    {
      from: dateRange.from.toISOString(),
      to: dateRange.to.toISOString(),
      platforms,
    },
    { placeholderData: placeholderCreatives }
  );

  const data = creativesQuery.data ?? placeholderCreatives;

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        header: "Creative",
        cell: (info) => (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
              <ImageIcon className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate max-w-[200px]">{info.getValue()}</p>
              <p className="text-xs text-muted-foreground">{info.row.original.format}</p>
            </div>
          </div>
        ),
      }),
      columnHelper.accessor("platform", {
        header: "Platform",
        cell: (info) => (
          <span className={cn("inline-flex px-2 py-0.5 rounded-full text-xs font-medium", platformColors[info.getValue()])}>
            {platformLabels[info.getValue()] ?? info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("impressions", {
        header: "Impressions",
        cell: (info) => <span className="text-sm text-foreground">{formatNumber(info.getValue(), true)}</span>,
      }),
      columnHelper.accessor("clicks", {
        header: "Clicks",
        cell: (info) => <span className="text-sm text-foreground">{formatNumber(info.getValue(), true)}</span>,
      }),
      columnHelper.accessor("ctr", {
        header: "CTR",
        cell: (info) => <span className="text-sm text-foreground">{info.getValue().toFixed(1)}%</span>,
      }),
      columnHelper.accessor("spend", {
        header: "Spend",
        cell: (info) => <span className="text-sm text-foreground">{formatCurrency(info.getValue(), "USD", true)}</span>,
      }),
      columnHelper.accessor("roas", {
        header: "ROAS",
        cell: (info) => (
          <span className={cn("text-sm font-medium", info.getValue() >= 4 ? "text-emerald-400" : info.getValue() >= 2.5 ? "text-yellow-400" : "text-red-400")}>
            {formatROAS(info.getValue())}
          </span>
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
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 8 } },
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Creative Performance</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Analyze which creatives drive the best results across platforms
          </p>
        </div>
        <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
          <button
            onClick={() => setViewMode("grid")}
            className={cn("p-2 rounded-md transition-colors", viewMode === "grid" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={cn("p-2 rounded-md transition-colors", viewMode === "table" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {viewMode === "grid" ? (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {data.map((creative) => (
            <div key={creative.id} className="bg-card rounded-xl border card-hover overflow-hidden">
              <div className="aspect-video bg-muted flex items-center justify-center">
                <ImageIcon className="w-10 h-10 text-muted-foreground/50" />
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-sm font-medium text-foreground truncate">{creative.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn("inline-flex px-2 py-0.5 rounded-full text-xs font-medium", platformColors[creative.platform])}>
                      {platformLabels[creative.platform]}
                    </span>
                    <span className="text-xs text-muted-foreground">{creative.format}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Eye className="w-3.5 h-3.5" />
                    {formatNumber(creative.impressions, true)}
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MousePointer className="w-3.5 h-3.5" />
                    {creative.ctr.toFixed(1)}% CTR
                  </div>
                  <div className="text-muted-foreground">
                    Spend: {formatCurrency(creative.spend, "USD", true)}
                  </div>
                  <div className={cn("font-medium", creative.roas >= 4 ? "text-emerald-400" : creative.roas >= 2.5 ? "text-yellow-400" : "text-red-400")}>
                    ROAS: {formatROAS(creative.roas)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="bg-card rounded-xl border p-6">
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

          {table.getPageCount() > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
              <span className="text-xs text-muted-foreground">
                Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
