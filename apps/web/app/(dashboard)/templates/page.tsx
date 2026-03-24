"use client";

import { useState } from "react";
import {
  FileText,
  Mail,
  MessageSquare,
  Send,
  Megaphone,
  PenTool,
  ChevronDown,
  Plus,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Template {
  id: string;
  name: string;
  description: string;
  score: number;
  category: string;
  icon: typeof FileText;
  iconColor: string;
  iconBg: string;
}

const templates: Template[] = [
  {
    id: "1",
    name: "Enterprise Value Prop (Optimized)",
    description:
      "High-converting value proposition template tailored for enterprise decision-makers. Highlights ROI and scalability.",
    score: 85,
    category: "Value Prop",
    icon: FileText,
    iconColor: "text-orange-400",
    iconBg: "bg-orange-500/10",
  },
  {
    id: "2",
    name: "Generic Follow Up (Needs Work)",
    description:
      "Basic follow-up template for post-meeting touchpoints. Requires personalization improvements.",
    score: 35,
    category: "Follow Up",
    icon: Mail,
    iconColor: "text-blue-400",
    iconBg: "bg-blue-500/10",
  },
  {
    id: "3",
    name: "Intro - SaaS Founders",
    description:
      "Introduction email targeting SaaS founders. Focuses on pain points around churn and growth metrics.",
    score: 65,
    category: "Introduction",
    icon: Send,
    iconColor: "text-purple-400",
    iconBg: "bg-purple-500/10",
  },
  {
    id: "4",
    name: "Demo Follow-up",
    description:
      "Post-demo follow-up sequence with key takeaways and next steps. Includes calendar link integration.",
    score: 78,
    category: "Follow Up",
    icon: MessageSquare,
    iconColor: "text-cyan-400",
    iconBg: "bg-cyan-500/10",
  },
  {
    id: "5",
    name: "Cold Outreach - VP Sales",
    description:
      "Cold outreach template aimed at VP of Sales personas. Needs stronger opening hook and social proof.",
    score: 42,
    category: "Outreach",
    icon: Megaphone,
    iconColor: "text-rose-400",
    iconBg: "bg-rose-500/10",
  },
  {
    id: "6",
    name: "Meeting Confirmation",
    description:
      "Automated meeting confirmation with agenda preview and attendee details. High open rate performer.",
    score: 90,
    category: "Operational",
    icon: PenTool,
    iconColor: "text-emerald-400",
    iconBg: "bg-emerald-500/10",
  },
];

function getScoreColor(score: number) {
  if (score >= 80) return { bg: "bg-emerald-500/10", text: "text-emerald-400" };
  if (score >= 60) return { bg: "bg-yellow-500/10", text: "text-yellow-400" };
  return { bg: "bg-red-500/10", text: "text-red-400" };
}

export default function TemplatesPage() {
  const [filter, setFilter] = useState("All Users");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Marketing Templates
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your email and message templates
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={cn(
                "appearance-none bg-card border rounded-lg px-4 py-2 pr-9 text-sm text-foreground",
                "focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              )}
            >
              <option>All Users</option>
              <option>My Templates</option>
              <option>Shared</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          <button
            className={cn(
              "inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white",
              "hover:bg-emerald-500 transition-colors"
            )}
          >
            <Plus className="h-4 w-4" />
            New Template
          </button>
        </div>
      </div>

      {/* Template Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => {
          const scoreColor = getScoreColor(template.score);
          const Icon = template.icon;

          return (
            <div
              key={template.id}
              className={cn(
                "bg-card rounded-xl border p-5 flex flex-col gap-4",
                "hover:border-muted-foreground/30 transition-colors"
              )}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between">
                <div
                  className={cn(
                    "flex items-center justify-center h-10 w-10 rounded-lg",
                    template.iconBg
                  )}
                >
                  <Icon className={cn("h-5 w-5", template.iconColor)} />
                </div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    scoreColor.bg,
                    scoreColor.text
                  )}
                >
                  Score: {template.score}
                </span>
              </div>

              {/* Card Body */}
              <div className="flex-1 space-y-2">
                <h3 className="text-sm font-bold text-foreground leading-snug">
                  {template.name}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {template.description}
                </p>
              </div>

              {/* Card Footer */}
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span
                  className={cn(
                    "inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                  )}
                >
                  {template.category}
                </span>
                <button className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors">
                  <Pencil className="h-3 w-3" />
                  Edit
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
