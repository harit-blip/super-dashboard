import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Platform = "meta" | "google" | "tiktok";

export const ALL_PLATFORMS: Platform[] = ["meta", "google", "tiktok"];

export interface DateRange {
  from: Date;
  to: Date;
}

interface FilterState {
  dateRange: DateRange;
  compareRange: DateRange | null;
  platforms: Platform[];
  setDateRange: (range: DateRange) => void;
  setCompareRange: (range: DateRange | null) => void;
  setPlatforms: (platforms: Platform[]) => void;
  togglePlatform: (platform: Platform) => void;
  resetFilters: () => void;
}

function getDefaultDateRange(): DateRange {
  const to = new Date();
  to.setHours(23, 59, 59, 999);
  const from = new Date();
  from.setDate(from.getDate() - 30);
  from.setHours(0, 0, 0, 0);
  return { from, to };
}

export const useFilterStore = create<FilterState>()(
  persist(
    (set, get) => ({
      dateRange: getDefaultDateRange(),
      compareRange: null,
      platforms: [...ALL_PLATFORMS],

      setDateRange: (range: DateRange) => set({ dateRange: range }),

      setCompareRange: (range: DateRange | null) =>
        set({ compareRange: range }),

      setPlatforms: (platforms: Platform[]) => set({ platforms }),

      togglePlatform: (platform: Platform) => {
        const current = get().platforms;
        if (current.includes(platform)) {
          // Don't allow deselecting all platforms
          if (current.length > 1) {
            set({ platforms: current.filter((p) => p !== platform) });
          }
        } else {
          set({ platforms: [...current, platform] });
        }
      },

      resetFilters: () =>
        set({
          dateRange: getDefaultDateRange(),
          compareRange: null,
          platforms: [...ALL_PLATFORMS],
        }),
    }),
    {
      name: "attribridge-filters",
      partialize: (state) => ({
        dateRange: state.dateRange,
        compareRange: state.compareRange,
        platforms: state.platforms,
      }),
      storage: {
        getItem: (name) => {
          const str = localStorage.getItem(name);
          if (!str) return null;
          const parsed = JSON.parse(str);
          // Rehydrate Date objects
          if (parsed?.state?.dateRange) {
            parsed.state.dateRange.from = new Date(
              parsed.state.dateRange.from
            );
            parsed.state.dateRange.to = new Date(parsed.state.dateRange.to);
          }
          if (parsed?.state?.compareRange) {
            parsed.state.compareRange.from = new Date(
              parsed.state.compareRange.from
            );
            parsed.state.compareRange.to = new Date(
              parsed.state.compareRange.to
            );
          }
          return parsed;
        },
        setItem: (name, value) => localStorage.setItem(name, JSON.stringify(value)),
        removeItem: (name) => localStorage.removeItem(name),
      },
    }
  )
);
