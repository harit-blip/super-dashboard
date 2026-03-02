"use client";

import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn, formatCurrency, formatNumber, formatROAS } from "@/lib/utils";

interface KpiCardProps {
  title: string;
  value: number;
  change?: number;
  comparisonValue?: number;
  format: "currency" | "number" | "percentage" | "roas";
  invertChange?: boolean;
  currency?: string;
}

export function KpiCard({
  title,
  value,
  change = 0,
  comparisonValue,
  format,
  invertChange = false,
  currency = "USD",
}: KpiCardProps) {
  const formattedValue = formatValue(value, format, currency);
  const isPositive = invertChange ? change < 0 : change > 0;
  const isNeutral = change === 0;
  const changeColor = isNeutral
    ? "text-muted-foreground"
    : isPositive
      ? "text-emerald-500"
      : "text-red-500";

  const ChangeTrendIcon = isNeutral
    ? Minus
    : isPositive
      ? TrendingUp
      : TrendingDown;

  return (
    <div className="kpi-card">
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <p className="text-2xl font-bold text-foreground mt-1">{formattedValue}</p>
      <div className="flex items-center gap-1.5 mt-2">
        <ChangeTrendIcon className={cn("w-3.5 h-3.5", changeColor)} />
        <span className={cn("text-sm font-medium", changeColor)}>
          {change >= 0 ? "+" : ""}
          {change.toFixed(1)}%
        </span>
        {comparisonValue !== undefined && (
          <span className="text-xs text-muted-foreground ml-1">
            vs {formatValue(comparisonValue, format, currency)}
          </span>
        )}
      </div>
    </div>
  );
}

function formatValue(
  value: number,
  format: string,
  currency: string
): string {
  switch (format) {
    case "currency":
      return formatCurrency(value, currency, true);
    case "number":
      return formatNumber(value, true);
    case "percentage":
      return `${value.toFixed(1)}%`;
    case "roas":
      return formatROAS(value);
    default:
      return String(value);
  }
}
