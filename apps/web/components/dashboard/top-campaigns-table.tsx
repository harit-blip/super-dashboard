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
import { ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn, formatCurrency, formatROAS, formatNumber } from "@/lib/utils";

interface Campaign {
  id: string;
  name: string;
  platform: string;
  spend: number;
  revenue: number;
  roas: number;
  conversions: number;
  cpa: number;
}

interface TopCampaignsTableProps {
  data: Campaign[];
}

const platformLabels: Record<string, string> = {
  meta: "Meta",
  google: "Google",
  tiktok: "TikTok",
};

const platformColors: Record<string, string> = {
  meta: "bg-blue-500/10 text-blue-400",
  google: "bg-emerald-500/10 text-emerald-400",
  tiktok: "bg-pink-500/10 text-pink-400",
};

const columnHelper = createColumnHelper<Campaign>();

export function TopCampaignsTable({ data }: TopCampaignsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "spend", desc: true },
  ]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        header: "Campaign",
        cell: (info) => (
          <span className="text-sm font-medium text-foreground truncate max-w-[200px] block">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("platform", {
        header: "Platform",
        cell: (info) => {
          const platform = info.getValue();
          return (
            <span
              className={cn(
                "inline-flex px-2 py-0.5 rounded-full text-xs font-medium",
                platformColors[platform] ?? "bg-muted text-muted-foreground"
              )}
            >
              {platformLabels[platform] ?? platform}
            </span>
          );
        },
      }),
      columnHelper.accessor("spend", {
        header: "Spend",
        cell: (info) => (
          <span className="text-sm text-foreground">
            {formatCurrency(info.getValue(), "USD", true)}
          </span>
        ),
      }),
      columnHelper.accessor("revenue", {
        header: "Revenue",
        cell: (info) => (
          <span className="text-sm text-foreground">
            {formatCurrency(info.getValue(), "USD", true)}
          </span>
        ),
      }),
      columnHelper.accessor("roas", {
        header: "ROAS",
        cell: (info) => (
          <span
            className={cn(
              "text-sm font-medium",
              info.getValue() >= 3
                ? "text-emerald-400"
                : info.getValue() >= 2
                  ? "text-yellow-400"
                  : "text-red-400"
            )}
          >
            {formatROAS(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("conversions", {
        header: "Conv.",
        cell: (info) => (
          <span className="text-sm text-foreground">
            {formatNumber(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("cpa", {
        header: "CPA",
        cell: (info) => (
          <span className="text-sm text-foreground">
            {formatCurrency(info.getValue())}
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
    initialState: {
      pagination: { pageSize: 5 },
    },
  });

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No campaign data available
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="text-left text-xs font-medium text-muted-foreground px-2 py-2"
                  >
                    {header.isPlaceholder ? null : (
                      <button
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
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
              <tr
                key={row.id}
                className="border-b border-border/50 hover:bg-accent/30 transition-colors"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-2 py-2.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {table.getPageCount() > 1 && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          <span className="text-xs text-muted-foreground">
            Page {table.getState().pagination.pageIndex + 1} of{" "}
            {table.getPageCount()}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
