"use client";

import { cn } from "@/lib/utils";
import { useFilterStore, type Platform, ALL_PLATFORMS } from "@/stores/filter-store";

const platformConfig: Record<
  Platform,
  { label: string; color: string; activeColor: string }
> = {
  meta: {
    label: "Meta",
    color: "text-blue-400",
    activeColor: "bg-blue-600 text-white border-blue-600",
  },
  google: {
    label: "Google",
    color: "text-emerald-400",
    activeColor: "bg-emerald-600 text-white border-emerald-600",
  },
  tiktok: {
    label: "TikTok",
    color: "text-pink-400",
    activeColor: "bg-pink-600 text-white border-pink-600",
  },
};

export function PlatformFilter() {
  const { platforms, togglePlatform, setPlatforms } = useFilterStore();

  const allSelected = platforms.length === ALL_PLATFORMS.length;

  const handleAllClick = () => {
    if (allSelected) return;
    setPlatforms([...ALL_PLATFORMS]);
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={handleAllClick}
        className={cn(
          "chip border",
          allSelected
            ? "bg-brand-600 text-white border-brand-600"
            : "chip-inactive border-border"
        )}
      >
        All
      </button>
      {ALL_PLATFORMS.map((platform) => {
        const config = platformConfig[platform];
        const isActive = platforms.includes(platform);
        return (
          <button
            key={platform}
            onClick={() => togglePlatform(platform)}
            className={cn(
              "chip border",
              isActive ? config.activeColor : "chip-inactive border-border"
            )}
          >
            {config.label}
          </button>
        );
      })}
    </div>
  );
}
