"use client";

import { useState, useRef, useEffect } from "react";
import { Calendar, ChevronDown, ArrowRightLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFilterStore, type DateRange } from "@/stores/filter-store";

interface PresetRange {
  label: string;
  getValue: () => DateRange;
}

const presets: PresetRange[] = [
  {
    label: "Today",
    getValue: () => {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return { from, to };
    },
  },
  {
    label: "Yesterday",
    getValue: () => {
      const now = new Date();
      const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
      return { from, to };
    },
  },
  {
    label: "Last 7 days",
    getValue: () => {
      const to = new Date();
      to.setHours(23, 59, 59, 999);
      const from = new Date();
      from.setDate(from.getDate() - 7);
      from.setHours(0, 0, 0, 0);
      return { from, to };
    },
  },
  {
    label: "Last 14 days",
    getValue: () => {
      const to = new Date();
      to.setHours(23, 59, 59, 999);
      const from = new Date();
      from.setDate(from.getDate() - 14);
      from.setHours(0, 0, 0, 0);
      return { from, to };
    },
  },
  {
    label: "Last 30 days",
    getValue: () => {
      const to = new Date();
      to.setHours(23, 59, 59, 999);
      const from = new Date();
      from.setDate(from.getDate() - 30);
      from.setHours(0, 0, 0, 0);
      return { from, to };
    },
  },
  {
    label: "Last 90 days",
    getValue: () => {
      const to = new Date();
      to.setHours(23, 59, 59, 999);
      const from = new Date();
      from.setDate(from.getDate() - 90);
      from.setHours(0, 0, 0, 0);
      return { from, to };
    },
  },
];

export function DateRangePicker() {
  const { dateRange, compareRange, setDateRange, setCompareRange } =
    useFilterStore();
  const [open, setOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [compareEnabled, setCompareEnabled] = useState(!!compareRange);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const displayText = `${formatDate(dateRange.from)} - ${formatDate(dateRange.to)}`;

  const handlePresetSelect = (preset: PresetRange) => {
    const range = preset.getValue();
    setDateRange(range);

    if (compareEnabled) {
      const days = Math.ceil(
        (range.to.getTime() - range.from.getTime()) / (1000 * 60 * 60 * 24)
      );
      const compFrom = new Date(range.from);
      compFrom.setDate(compFrom.getDate() - days);
      const compTo = new Date(range.from);
      compTo.setDate(compTo.getDate() - 1);
      compTo.setHours(23, 59, 59, 999);
      setCompareRange({ from: compFrom, to: compTo });
    }

    setOpen(false);
  };

  const handleCustomApply = () => {
    if (customFrom && customTo) {
      const from = new Date(customFrom);
      from.setHours(0, 0, 0, 0);
      const to = new Date(customTo);
      to.setHours(23, 59, 59, 999);
      setDateRange({ from, to });
      setOpen(false);
      setShowCustom(false);
    }
  };

  const toggleCompare = () => {
    if (compareEnabled) {
      setCompareRange(null);
      setCompareEnabled(false);
    } else {
      const days = Math.ceil(
        (dateRange.to.getTime() - dateRange.from.getTime()) /
          (1000 * 60 * 60 * 24)
      );
      const compFrom = new Date(dateRange.from);
      compFrom.setDate(compFrom.getDate() - days);
      const compTo = new Date(dateRange.from);
      compTo.setDate(compTo.getDate() - 1);
      compTo.setHours(23, 59, 59, 999);
      setCompareRange({ from: compFrom, to: compTo });
      setCompareEnabled(true);
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
          "bg-secondary text-foreground hover:bg-secondary/80 border border-border",
          open && "ring-2 ring-brand-500/20"
        )}
      >
        <Calendar className="w-4 h-4 text-muted-foreground" />
        <span className="hidden sm:inline">{displayText}</span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50 animate-fade-in">
          {!showCustom ? (
            <>
              {/* Preset ranges */}
              <div className="p-2 space-y-0.5">
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => handlePresetSelect(preset)}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-foreground hover:bg-accent transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Custom range button */}
              <div className="border-t border-border p-2">
                <button
                  onClick={() => setShowCustom(true)}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-foreground hover:bg-accent transition-colors"
                >
                  Custom range...
                </button>
              </div>

              {/* Comparison toggle */}
              <div className="border-t border-border p-3">
                <button
                  onClick={toggleCompare}
                  className={cn(
                    "flex items-center gap-2 text-sm transition-colors",
                    compareEnabled
                      ? "text-brand-400"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>Compare to previous period</span>
                </button>
                {compareRange && (
                  <p className="text-xs text-muted-foreground mt-1 ml-6">
                    {formatDate(compareRange.from)} -{" "}
                    {formatDate(compareRange.to)}
                  </p>
                )}
              </div>
            </>
          ) : (
            /* Custom range selector */
            <div className="p-4 space-y-3">
              <h3 className="text-sm font-medium text-foreground">
                Custom Range
              </h3>
              <div className="space-y-2">
                <div>
                  <label className="text-xs text-muted-foreground">From</label>
                  <input
                    type="date"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="w-full mt-1 px-3 py-2 bg-secondary rounded-lg text-sm text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">To</label>
                  <input
                    type="date"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="w-full mt-1 px-3 py-2 bg-secondary rounded-lg text-sm text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowCustom(false)}
                  className="flex-1 px-3 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg border border-border transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCustomApply}
                  disabled={!customFrom || !customTo}
                  className="flex-1 px-3 py-2 text-sm text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
