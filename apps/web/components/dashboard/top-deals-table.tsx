"use client";

import { cn, formatCurrency } from "@/lib/utils";

interface Deal {
  id: string;
  name: string;
  company: string;
  value: number;
  stage: string;
  probability: number;
  owner: string;
  closeDate: string;
}

const stageColors: Record<string, string> = {
  Lead: "bg-purple-500/10 text-purple-400",
  Qualified: "bg-indigo-500/10 text-indigo-400",
  Proposal: "bg-blue-500/10 text-blue-400",
  Negotiation: "bg-cyan-500/10 text-cyan-400",
  "Closed Won": "bg-emerald-500/10 text-emerald-400",
};

const topDeals: Deal[] = [
  {
    id: "1",
    name: "Enterprise License",
    company: "Acme Corp",
    value: 48000,
    stage: "Negotiation",
    probability: 75,
    owner: "Sarah K.",
    closeDate: "Apr 2",
  },
  {
    id: "2",
    name: "Annual Subscription",
    company: "TechStart Inc",
    value: 36000,
    stage: "Proposal",
    probability: 60,
    owner: "Mike R.",
    closeDate: "Apr 8",
  },
  {
    id: "3",
    name: "Platform Migration",
    company: "GlobalTech",
    value: 28500,
    stage: "Qualified",
    probability: 40,
    owner: "Alex W.",
    closeDate: "Apr 15",
  },
  {
    id: "4",
    name: "Custom Integration",
    company: "DataFlow Systems",
    value: 22000,
    stage: "Proposal",
    probability: 55,
    owner: "Sarah K.",
    closeDate: "Apr 10",
  },
  {
    id: "5",
    name: "Team Plan Upgrade",
    company: "Bright Solutions",
    value: 18000,
    stage: "Negotiation",
    probability: 80,
    owner: "Mike R.",
    closeDate: "Mar 30",
  },
];

export function TopDealsTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left text-xs font-medium text-muted-foreground px-2 py-2">
              Deal
            </th>
            <th className="text-left text-xs font-medium text-muted-foreground px-2 py-2">
              Stage
            </th>
            <th className="text-right text-xs font-medium text-muted-foreground px-2 py-2">
              Value
            </th>
            <th className="text-right text-xs font-medium text-muted-foreground px-2 py-2">
              Prob.
            </th>
            <th className="text-right text-xs font-medium text-muted-foreground px-2 py-2 hidden sm:table-cell">
              Close
            </th>
          </tr>
        </thead>
        <tbody>
          {topDeals.map((deal) => (
            <tr
              key={deal.id}
              className="border-b border-border/50 hover:bg-accent/30 transition-colors"
            >
              <td className="px-2 py-2.5">
                <p className="text-sm font-medium text-foreground truncate max-w-[160px]">
                  {deal.name}
                </p>
                <p className="text-xs text-muted-foreground">{deal.company}</p>
              </td>
              <td className="px-2 py-2.5">
                <span
                  className={cn(
                    "inline-flex px-2 py-0.5 rounded-full text-xs font-medium",
                    stageColors[deal.stage] ?? "bg-muted text-muted-foreground"
                  )}
                >
                  {deal.stage}
                </span>
              </td>
              <td className="px-2 py-2.5 text-right">
                <span className="text-sm font-medium text-foreground">
                  {formatCurrency(deal.value, "USD", true)}
                </span>
              </td>
              <td className="px-2 py-2.5 text-right">
                <span
                  className={cn(
                    "text-sm font-medium",
                    deal.probability >= 70
                      ? "text-emerald-400"
                      : deal.probability >= 50
                        ? "text-yellow-400"
                        : "text-muted-foreground"
                  )}
                >
                  {deal.probability}%
                </span>
              </td>
              <td className="px-2 py-2.5 text-right hidden sm:table-cell">
                <span className="text-sm text-muted-foreground">
                  {deal.closeDate}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
