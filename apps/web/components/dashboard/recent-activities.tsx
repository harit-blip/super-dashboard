"use client";

import {
  Phone,
  Mail,
  FileText,
  Handshake,
  UserPlus,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Activity {
  id: string;
  type: "call" | "email" | "note" | "deal" | "contact" | "meeting";
  title: string;
  description: string;
  time: string;
  user: string;
}

const activityConfig: Record<
  Activity["type"],
  { icon: typeof Phone; color: string; bg: string }
> = {
  call: { icon: Phone, color: "text-green-400", bg: "bg-green-500/10" },
  email: { icon: Mail, color: "text-blue-400", bg: "bg-blue-500/10" },
  note: { icon: FileText, color: "text-yellow-400", bg: "bg-yellow-500/10" },
  deal: { icon: Handshake, color: "text-purple-400", bg: "bg-purple-500/10" },
  contact: { icon: UserPlus, color: "text-pink-400", bg: "bg-pink-500/10" },
  meeting: { icon: MessageSquare, color: "text-cyan-400", bg: "bg-cyan-500/10" },
};

const recentActivities: Activity[] = [
  {
    id: "1",
    type: "deal",
    title: "Deal moved to Negotiation",
    description: "Enterprise Plan - Acme Corp",
    time: "10 min ago",
    user: "Sarah K.",
  },
  {
    id: "2",
    type: "call",
    title: "Call completed",
    description: "Follow-up with John at TechStart",
    time: "25 min ago",
    user: "Mike R.",
  },
  {
    id: "3",
    type: "email",
    title: "Email sent",
    description: "Proposal sent to GlobalTech Inc",
    time: "1 hour ago",
    user: "Sarah K.",
  },
  {
    id: "4",
    type: "contact",
    title: "New contact added",
    description: "Lisa Chen - VP of Marketing",
    time: "2 hours ago",
    user: "Alex W.",
  },
  {
    id: "5",
    type: "meeting",
    title: "Meeting scheduled",
    description: "Demo call with DataFlow Systems",
    time: "3 hours ago",
    user: "Mike R.",
  },
  {
    id: "6",
    type: "note",
    title: "Note added",
    description: "Budget approval pending for Q2 deal",
    time: "4 hours ago",
    user: "Sarah K.",
  },
];

export function RecentActivities() {
  return (
    <div className="space-y-1">
      {recentActivities.map((activity) => {
        const config = activityConfig[activity.type];
        const Icon = config.icon;
        return (
          <div
            key={activity.id}
            className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-accent/50 transition-colors"
          >
            <div
              className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                config.bg
              )}
            >
              <Icon className={cn("w-4 h-4", config.color)} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {activity.title}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {activity.description}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-xs text-muted-foreground">{activity.time}</p>
              <p className="text-xs text-muted-foreground">{activity.user}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
