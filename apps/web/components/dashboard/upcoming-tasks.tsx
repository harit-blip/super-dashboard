"use client";

import { Circle, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  contact: string;
  dueDate: string;
  priority: "high" | "medium" | "low";
  completed: boolean;
}

const priorityConfig: Record<
  Task["priority"],
  { color: string; label: string }
> = {
  high: { color: "text-red-400", label: "High" },
  medium: { color: "text-yellow-400", label: "Medium" },
  low: { color: "text-green-400", label: "Low" },
};

const tasks: Task[] = [
  {
    id: "1",
    title: "Follow up on proposal",
    contact: "Acme Corp - John Smith",
    dueDate: "Today",
    priority: "high",
    completed: false,
  },
  {
    id: "2",
    title: "Send contract draft",
    contact: "TechStart - Maria G.",
    dueDate: "Today",
    priority: "high",
    completed: false,
  },
  {
    id: "3",
    title: "Schedule demo call",
    contact: "GlobalTech - David L.",
    dueDate: "Tomorrow",
    priority: "medium",
    completed: false,
  },
  {
    id: "4",
    title: "Review pricing",
    contact: "DataFlow - Lisa C.",
    dueDate: "Tomorrow",
    priority: "medium",
    completed: false,
  },
  {
    id: "5",
    title: "Update contact info",
    contact: "Bright Solutions - Tom B.",
    dueDate: "Mar 26",
    priority: "low",
    completed: true,
  },
  {
    id: "6",
    title: "Prepare quarterly report",
    contact: "Internal",
    dueDate: "Mar 28",
    priority: "low",
    completed: false,
  },
];

export function UpcomingTasks() {
  return (
    <div className="space-y-1">
      {tasks.map((task) => {
        const priority = priorityConfig[task.priority];
        return (
          <div
            key={task.id}
            className={cn(
              "flex items-start gap-3 p-2.5 rounded-lg hover:bg-accent/50 transition-colors",
              task.completed && "opacity-50"
            )}
          >
            <div className="mt-0.5 flex-shrink-0">
              {task.completed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p
                className={cn(
                  "text-sm font-medium text-foreground truncate",
                  task.completed && "line-through"
                )}
              >
                {task.title}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {task.contact}
              </p>
            </div>
            <div className="text-right flex-shrink-0 space-y-0.5">
              <div className="flex items-center gap-1">
                {task.dueDate === "Today" && !task.completed ? (
                  <AlertCircle className="w-3 h-3 text-red-400" />
                ) : (
                  <Clock className="w-3 h-3 text-muted-foreground" />
                )}
                <span
                  className={cn(
                    "text-xs",
                    task.dueDate === "Today" && !task.completed
                      ? "text-red-400 font-medium"
                      : "text-muted-foreground"
                  )}
                >
                  {task.dueDate}
                </span>
              </div>
              <span className={cn("text-xs", priority.color)}>
                {priority.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
