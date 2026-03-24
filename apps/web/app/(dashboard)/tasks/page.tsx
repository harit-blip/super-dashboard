"use client";

import { useState } from "react";
import {
  CheckSquare,
  Clock,
  AlertCircle,
  Circle,
  ListTodo,
  Plus,
  Search,
  ChevronDown,
  Pencil,
  Trash2,
  Phone,
  Archive,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Task {
  id: string;
  title: string;
  description: string;
  priority: "Business" | "Urgent" | "Normal";
  dueDate: string;
  tags: string[];
  completed: boolean;
  archived: boolean;
}

const mockTasks: Task[] = [
  {
    id: "1",
    title: "Follow up with Acme Corp on Q2 proposal",
    description:
      "Send revised pricing proposal and schedule a follow-up meeting to discuss partnership terms for next quarter.",
    priority: "Urgent",
    dueDate: "Mar 25, 2026",
    tags: ["Call", "Follow-up"],
    completed: false,
    archived: false,
  },
  {
    id: "2",
    title: "Prepare quarterly business review deck",
    description:
      "Compile performance metrics, revenue data, and strategic recommendations for the Q1 business review presentation.",
    priority: "Business",
    dueDate: "Mar 28, 2026",
    tags: ["Report"],
    completed: false,
    archived: false,
  },
  {
    id: "3",
    title: "Update CRM records for new leads",
    description:
      "Import and categorize 45 new leads from the trade show into the CRM system with proper tagging and assignment.",
    priority: "Normal",
    dueDate: "Mar 26, 2026",
    tags: ["Data Entry"],
    completed: false,
    archived: false,
  },
  {
    id: "4",
    title: "Schedule demo for Globex Industries",
    description:
      "Coordinate with the sales engineering team to set up a product demo for the Globex Industries stakeholders.",
    priority: "Urgent",
    dueDate: "Mar 24, 2026",
    tags: ["Call", "Demo"],
    completed: false,
    archived: false,
  },
  {
    id: "5",
    title: "Review and approve marketing collateral",
    description:
      "Review the updated brochures, one-pagers, and email templates before the campaign launch next week.",
    priority: "Business",
    dueDate: "Mar 30, 2026",
    tags: ["Review"],
    completed: false,
    archived: false,
  },
  {
    id: "6",
    title: "Onboard new team member - Sarah Chen",
    description:
      "Prepare onboarding materials, schedule intro meetings, and set up system access for the new account executive.",
    priority: "Normal",
    dueDate: "Mar 27, 2026",
    tags: ["Onboarding"],
    completed: false,
    archived: false,
  },
  {
    id: "7",
    title: "Close contract with Wayne Enterprises",
    description:
      "Finalize contract terms and get signatures for the annual service agreement renewal.",
    priority: "Business",
    dueDate: "Mar 15, 2026",
    tags: ["Archive", "Contract"],
    completed: true,
    archived: true,
  },
  {
    id: "8",
    title: "Submit expense report for client dinners",
    description:
      "Compile receipts and submit the expense report for Q1 client entertainment expenses.",
    priority: "Normal",
    dueDate: "Mar 10, 2026",
    tags: ["Archive", "Finance"],
    completed: true,
    archived: true,
  },
  {
    id: "9",
    title: "Complete compliance training module",
    description:
      "Finish the mandatory annual compliance and data privacy training certification.",
    priority: "Urgent",
    dueDate: "Mar 12, 2026",
    tags: ["Archive", "Training"],
    completed: true,
    archived: true,
  },
  {
    id: "10",
    title: "Migrate legacy data to new platform",
    description:
      "Transfer historical customer data from the old system to the new CRM platform.",
    priority: "Business",
    dueDate: "Mar 08, 2026",
    tags: ["Archive", "Data Entry"],
    completed: true,
    archived: true,
  },
  {
    id: "11",
    title: "Set up automated email sequences",
    description:
      "Configure drip campaigns for new lead nurturing and post-demo follow-up workflows.",
    priority: "Normal",
    dueDate: "Mar 05, 2026",
    tags: ["Archive"],
    completed: true,
    archived: true,
  },
  {
    id: "12",
    title: "Audit client account permissions",
    description:
      "Review and update access permissions across all active client accounts for security compliance.",
    priority: "Urgent",
    dueDate: "Mar 03, 2026",
    tags: ["Archive"],
    completed: true,
    archived: true,
  },
  {
    id: "13",
    title: "Send invoice batch for February",
    description:
      "Generate and send all outstanding invoices for February billing cycle.",
    priority: "Business",
    dueDate: "Mar 18, 2026",
    tags: ["Call"],
    completed: false,
    archived: false,
  },
  {
    id: "14",
    title: "Renew software licenses",
    description:
      "Review and renew expiring SaaS licenses before end of month to avoid service interruption.",
    priority: "Normal",
    dueDate: "Mar 31, 2026",
    tags: ["Admin"],
    completed: false,
    archived: false,
  },
];

const priorityConfig = {
  Urgent: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/20" },
  Business: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/20" },
  Normal: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20" },
};

const kpiCards = [
  {
    label: "Total Tasks",
    value: 14,
    icon: ListTodo,
    iconBg: "bg-blue-500/10",
    iconColor: "text-blue-400",
  },
  {
    label: "Completed",
    value: 6,
    icon: CheckSquare,
    iconBg: "bg-emerald-500/10",
    iconColor: "text-emerald-400",
  },
  {
    label: "Overdue",
    value: 2,
    icon: AlertCircle,
    iconBg: "bg-red-500/10",
    iconColor: "text-red-400",
  },
  {
    label: "To Do",
    value: 6,
    icon: Clock,
    iconBg: "bg-yellow-500/10",
    iconColor: "text-yellow-400",
  },
];

export default function TasksPage() {
  const [activeTab, setActiveTab] = useState<"active" | "archive">("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const activeTasks = mockTasks.filter((t) => !t.archived);
  const archivedTasks = mockTasks.filter((t) => t.archived);

  const displayedTasks = activeTab === "active" ? activeTasks : archivedTasks;

  const filteredTasks = displayedTasks.filter((task) => {
    const matchesSearch =
      searchQuery === "" ||
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "completed" && task.completed) ||
      (statusFilter === "pending" && !task.completed);
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Task Management</h1>
          <p className="text-sm text-muted-foreground">
            Planning, Tracking &amp; Execution
          </p>
        </div>
        <button
          className={cn(
            "inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5",
            "text-sm font-medium text-white transition-colors hover:bg-red-700"
          )}
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border bg-card p-5 transition-colors"
          >
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-lg",
                  kpi.iconBg
                )}
              >
                <kpi.icon className={cn("h-5 w-5", kpi.iconColor)} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{kpi.label}</p>
                <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={cn(
              "w-full rounded-lg border bg-card py-2.5 pl-10 pr-4 text-sm text-foreground",
              "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            )}
          />
        </div>
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={cn(
              "appearance-none rounded-lg border bg-card py-2.5 pl-4 pr-10 text-sm text-foreground",
              "focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            )}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b">
        <button
          onClick={() => setActiveTab("active")}
          className={cn(
            "px-4 py-2.5 text-sm font-medium transition-colors",
            activeTab === "active"
              ? "border-b-2 border-blue-500 text-blue-400"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Active Tasks ({activeTasks.length})
        </button>
        <button
          onClick={() => setActiveTab("archive")}
          className={cn(
            "px-4 py-2.5 text-sm font-medium transition-colors",
            activeTab === "archive"
              ? "border-b-2 border-blue-500 text-blue-400"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Archive ({archivedTasks.length})
        </button>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className="group rounded-xl border bg-card p-4 transition-colors hover:border-blue-500/30"
          >
            <div className="flex items-start gap-3">
              {/* Checkbox */}
              <button className="mt-0.5 flex-shrink-0">
                {task.completed ? (
                  <CheckSquare className="h-5 w-5 text-emerald-400" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </button>

              {/* Content */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3
                    className={cn(
                      "text-sm font-semibold",
                      task.completed
                        ? "text-muted-foreground line-through"
                        : "text-foreground"
                    )}
                  >
                    {task.title}
                  </h3>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                      priorityConfig[task.priority].bg,
                      priorityConfig[task.priority].text,
                      priorityConfig[task.priority].border
                    )}
                  >
                    {task.priority}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {task.dueDate}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground line-clamp-1">
                  {task.description}
                </p>
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs",
                        "bg-muted/50 text-muted-foreground"
                      )}
                    >
                      {tag === "Call" && <Phone className="h-3 w-3" />}
                      {tag === "Archive" && <Archive className="h-3 w-3" />}
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <Pencil className="h-4 w-4" />
                </button>
                <button className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-red-500/10 hover:text-red-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredTasks.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-12">
            <ListTodo className="h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">No tasks found</p>
          </div>
        )}
      </div>
    </div>
  );
}
