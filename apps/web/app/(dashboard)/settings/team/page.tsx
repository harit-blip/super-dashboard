"use client";

import { useState } from "react";
import {
  Users,
  UserPlus,
  Mail,
  Shield,
  MoreHorizontal,
  Trash2,
  Edit,
  X,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/trpc";

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "invited" | "disabled";
  avatar: string | null;
  lastActive: string;
}

const roles = [
  { value: "admin", label: "Admin", description: "Full access to all settings and data" },
  { value: "manager", label: "Manager", description: "Can manage campaigns and view all data" },
  { value: "analyst", label: "Analyst", description: "Can view data and create reports" },
  { value: "viewer", label: "Viewer", description: "Read-only access to dashboards" },
];

const placeholderMembers: TeamMember[] = [
  { id: "1", name: "Sarah Chen", email: "sarah@attribridge.com", role: "admin", status: "active", avatar: null, lastActive: "2 min ago" },
  { id: "2", name: "Marcus Johnson", email: "marcus@attribridge.com", role: "manager", status: "active", avatar: null, lastActive: "1 hour ago" },
  { id: "3", name: "Emily Rodriguez", email: "emily@attribridge.com", role: "analyst", status: "active", avatar: null, lastActive: "3 hours ago" },
  { id: "4", name: "David Kim", email: "david@attribridge.com", role: "viewer", status: "active", avatar: null, lastActive: "Yesterday" },
  { id: "5", name: "Alex Thompson", email: "alex@company.com", role: "analyst", status: "invited", avatar: null, lastActive: "Invited 2 days ago" },
];

const roleColors: Record<string, string> = {
  admin: "bg-red-500/10 text-red-400",
  manager: "bg-brand-500/10 text-brand-400",
  analyst: "bg-emerald-500/10 text-emerald-400",
  viewer: "bg-slate-500/10 text-slate-400",
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-500",
  invited: "bg-amber-500",
  disabled: "bg-red-500",
};

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>(placeholderMembers);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("analyst");
  const [editingMember, setEditingMember] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const handleInvite = () => {
    if (!inviteEmail) return;

    const newMember: TeamMember = {
      id: Date.now().toString(),
      name: inviteEmail.split("@")[0],
      email: inviteEmail,
      role: inviteRole,
      status: "invited",
      avatar: null,
      lastActive: "Just invited",
    };

    setMembers([...members, newMember]);
    setInviteEmail("");
    setInviteRole("analyst");
    setShowInviteForm(false);
  };

  const handleRoleChange = (memberId: string, newRole: string) => {
    setMembers(
      members.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
    );
    setEditingMember(null);
  };

  const handleRemove = (memberId: string) => {
    setMembers(members.filter((m) => m.id !== memberId));
    setMenuOpen(null);
  };

  return (
    <div className="max-w-3xl space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-400" />
            Team Members
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage who has access to your AttriBridge workspace
          </p>
        </div>
        <button
          onClick={() => setShowInviteForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-brand-600 text-white hover:bg-brand-700 transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          Invite Member
        </button>
      </div>

      {/* Invite Form */}
      {showInviteForm && (
        <div className="bg-card rounded-xl border p-6 animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-foreground">Invite New Member</h3>
            <button
              onClick={() => setShowInviteForm(false)}
              className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="invite-email" className="block text-xs text-muted-foreground mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="invite-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-secondary text-foreground text-sm border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
              </div>
            </div>

            <div className="w-40">
              <label htmlFor="invite-role" className="block text-xs text-muted-foreground mb-1">
                Role
              </label>
              <select
                id="invite-role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-secondary text-foreground text-sm border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              >
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleInvite}
                disabled={!inviteEmail}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-brand-600 text-white hover:bg-brand-700 transition-colors disabled:opacity-50"
              >
                Send Invite
              </button>
            </div>
          </div>

          {/* Role descriptions */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {roles.map((role) => (
              <div
                key={role.value}
                className={cn(
                  "flex items-start gap-2 p-2 rounded-lg text-xs transition-colors",
                  inviteRole === role.value
                    ? "bg-brand-600/10 border border-brand-500/20"
                    : "text-muted-foreground"
                )}
              >
                <Shield className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-medium text-foreground">{role.label}:</span>{" "}
                  {role.description}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Members List */}
      <div className="bg-card rounded-xl border overflow-hidden">
        <div className="divide-y divide-border">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between p-4 hover:bg-accent/20 transition-colors"
            >
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-sm font-medium text-muted-foreground">
                    {member.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()}
                  </div>
                  <div
                    className={cn(
                      "absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card",
                      statusColors[member.status]
                    )}
                  />
                </div>

                {/* Info */}
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {member.name}
                    </p>
                    {member.status === "invited" && (
                      <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-400">
                        Pending
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{member.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Role Badge */}
                {editingMember === member.id ? (
                  <select
                    value={member.role}
                    onChange={(e) => handleRoleChange(member.id, e.target.value)}
                    onBlur={() => setEditingMember(null)}
                    autoFocus
                    className="px-2 py-1 rounded text-xs bg-secondary text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    {roles.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span
                    className={cn(
                      "inline-flex px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer",
                      roleColors[member.role]
                    )}
                    onClick={() => setEditingMember(member.id)}
                  >
                    {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                  </span>
                )}

                {/* Last active */}
                <span className="text-xs text-muted-foreground hidden sm:block w-24 text-right">
                  {member.lastActive}
                </span>

                {/* Actions Menu */}
                <div className="relative">
                  <button
                    onClick={() => setMenuOpen(menuOpen === member.id ? null : member.id)}
                    className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {menuOpen === member.id && (
                    <div className="absolute right-0 top-full mt-1 w-40 bg-card border border-border rounded-lg shadow-xl z-10 overflow-hidden">
                      <button
                        onClick={() => {
                          setEditingMember(member.id);
                          setMenuOpen(null);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-accent transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Change Role
                      </button>
                      <button
                        onClick={() => handleRemove(member.id)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span>{members.filter((m) => m.status === "active").length} active members</span>
        <span>{members.filter((m) => m.status === "invited").length} pending invites</span>
      </div>
    </div>
  );
}
