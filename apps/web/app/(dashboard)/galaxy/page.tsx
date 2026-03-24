"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const stars = [
  { top: "8%", left: "12%", size: 3, color: "bg-amber-400", opacity: 0.9 },
  { top: "15%", left: "75%", size: 2, color: "bg-blue-400", opacity: 0.7 },
  { top: "22%", left: "42%", size: 4, color: "bg-emerald-400", opacity: 0.8 },
  { top: "30%", left: "88%", size: 2, color: "bg-purple-400", opacity: 0.6 },
  { top: "35%", left: "25%", size: 3, color: "bg-amber-300", opacity: 0.9 },
  { top: "40%", left: "60%", size: 5, color: "bg-rose-400", opacity: 0.7 },
  { top: "48%", left: "15%", size: 2, color: "bg-cyan-400", opacity: 0.8 },
  { top: "55%", left: "80%", size: 3, color: "bg-amber-400", opacity: 0.6 },
  { top: "60%", left: "35%", size: 2, color: "bg-blue-300", opacity: 0.9 },
  { top: "68%", left: "70%", size: 4, color: "bg-emerald-300", opacity: 0.7 },
  { top: "72%", left: "10%", size: 3, color: "bg-violet-400", opacity: 0.8 },
  { top: "78%", left: "55%", size: 2, color: "bg-amber-300", opacity: 0.6 },
  { top: "82%", left: "90%", size: 3, color: "bg-rose-300", opacity: 0.9 },
  { top: "88%", left: "30%", size: 2, color: "bg-cyan-300", opacity: 0.7 },
  { top: "12%", left: "50%", size: 3, color: "bg-amber-400", opacity: 0.8 },
  { top: "45%", left: "92%", size: 2, color: "bg-blue-400", opacity: 0.6 },
  { top: "65%", left: "48%", size: 3, color: "bg-emerald-400", opacity: 0.9 },
  { top: "25%", left: "65%", size: 2, color: "bg-purple-300", opacity: 0.7 },
  { top: "52%", left: "5%", size: 4, color: "bg-amber-300", opacity: 0.8 },
  { top: "90%", left: "72%", size: 2, color: "bg-rose-400", opacity: 0.6 },
];

const deals = [
  { label: "Acme Corp", value: "$120K", top: "20%", left: "30%", size: 10, color: "bg-amber-400" },
  { label: "Globex", value: "$85K", top: "35%", left: "72%", size: 8, color: "bg-emerald-400" },
  { label: "Initech", value: "$200K", top: "60%", left: "22%", size: 12, color: "bg-blue-400" },
  { label: "Hooli", value: "$55K", top: "75%", left: "65%", size: 7, color: "bg-purple-400" },
  { label: "Umbrella", value: "$310K", top: "25%", left: "82%", size: 14, color: "bg-rose-400" },
  { label: "Stark Ind", value: "$175K", top: "70%", left: "40%", size: 11, color: "bg-cyan-400" },
];

const orbits = [
  { size: 200, borderColor: "border-amber-500/20" },
  { size: 320, borderColor: "border-amber-500/15" },
  { size: 440, borderColor: "border-amber-500/10" },
];

export default function GalaxyPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-wider text-amber-400">
            GALAXY
          </h1>
          <p className="text-sm text-muted-foreground mt-1 tracking-widest uppercase">
            System Model 6.0
          </p>
        </div>
      </div>

      {/* Galaxy Visualization */}
      <div className="relative bg-gradient-to-b from-slate-950 to-indigo-950 rounded-xl border overflow-hidden min-h-[600px]">
        {/* Background star field */}
        {stars.map((star, i) => (
          <div
            key={`star-${i}`}
            className={cn("absolute rounded-full", star.color)}
            style={{
              top: star.top,
              left: star.left,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
            }}
          />
        ))}

        {/* Orbit rings */}
        {orbits.map((orbit, i) => (
          <div
            key={`orbit-${i}`}
            className={cn(
              "absolute rounded-full border",
              orbit.borderColor
            )}
            style={{
              width: orbit.size,
              height: orbit.size,
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
            }}
          />
        ))}

        {/* Central sun — Total Pipeline */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 shadow-[0_0_60px_rgba(251,191,36,0.4)] flex items-center justify-center">
            <div className="text-center">
              <p className="text-xs font-semibold text-amber-950">Pipeline</p>
              <p className="text-lg font-black text-amber-950">$945K</p>
            </div>
          </div>
          <p className="text-xs text-amber-400/70 mt-2 tracking-wider uppercase">
            Total Pipeline
          </p>
        </div>

        {/* Deal nodes */}
        {deals.map((deal, i) => (
          <div
            key={`deal-${i}`}
            className="absolute group cursor-pointer"
            style={{ top: deal.top, left: deal.left }}
          >
            <div
              className={cn(
                "rounded-full transition-transform hover:scale-125",
                deal.color
              )}
              style={{
                width: deal.size * 2,
                height: deal.size * 2,
                boxShadow: `0 0 ${deal.size}px currentColor`,
              }}
            />
            <div className="absolute left-1/2 -translate-x-1/2 mt-1 hidden group-hover:flex flex-col items-center bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-1.5 z-10 whitespace-nowrap">
              <span className="text-xs font-medium text-foreground">
                {deal.label}
              </span>
              <span className="text-xs text-muted-foreground">
                {deal.value}
              </span>
            </div>
          </div>
        ))}

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
            Deal Size
          </p>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="text-xs text-muted-foreground">&lt;$100K</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-blue-400" />
              <span className="text-xs text-muted-foreground">$100-200K</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded-full bg-rose-400" />
              <span className="text-xs text-muted-foreground">&gt;$200K</span>
            </div>
          </div>
        </div>

        {/* Stats overlay */}
        <div className="absolute top-4 right-4 bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs text-muted-foreground">Active Deals</span>
              <span className="text-sm font-semibold text-foreground">6</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs text-muted-foreground">Avg Size</span>
              <span className="text-sm font-semibold text-foreground">$157K</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs text-muted-foreground">Win Rate</span>
              <span className="text-sm font-semibold text-emerald-400">68%</span>
            </div>
          </div>
        </div>

        {/* Add button */}
        <button className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 text-amber-950 hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20">
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
