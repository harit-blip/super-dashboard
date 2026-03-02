import { useFilterStore } from "@/stores/filter-store";

export function useDateRange() {
  const dateRange = useFilterStore((state) => state.dateRange);
  const compareRange = useFilterStore((state) => state.compareRange);
  const setDateRange = useFilterStore((state) => state.setDateRange);
  const setCompareRange = useFilterStore((state) => state.setCompareRange);

  const daysDiff = Math.ceil(
    (dateRange.to.getTime() - dateRange.from.getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    dateRange,
    compareRange,
    setDateRange,
    setCompareRange,
    daysDiff,
    formattedRange: `${dateRange.from.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    })} - ${dateRange.to.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })}`,
  };
}
