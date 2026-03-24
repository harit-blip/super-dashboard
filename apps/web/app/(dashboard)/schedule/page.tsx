"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  Calendar,
  Clock,
  Plus,
  ChevronLeft,
  ChevronRight,
  Video,
  Users,
  MapPin,
  MoreVertical,
  ExternalLink,
  Bell,
  Filter,
} from "lucide-react";

type ViewMode = "week" | "day" | "month";

interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  type: "meeting" | "call" | "demo" | "internal" | "follow-up";
  attendees: { name: string; avatar: string; role: "team" | "client" }[];
  location: string;
  meetLink: string;
  description: string;
  color: string;
}

const typeConfig: Record<string, { label: string; color: string; bg: string }> = {
  meeting: { label: "Meeting", color: "text-blue-400", bg: "bg-blue-500/20 border-blue-500/30" },
  call: { label: "Call", color: "text-green-400", bg: "bg-green-500/20 border-green-500/30" },
  demo: { label: "Demo", color: "text-purple-400", bg: "bg-purple-500/20 border-purple-500/30" },
  internal: { label: "Internal", color: "text-amber-400", bg: "bg-amber-500/20 border-amber-500/30" },
  "follow-up": { label: "Follow-up", color: "text-cyan-400", bg: "bg-cyan-500/20 border-cyan-500/30" },
};

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const weekDates = ["Mar 24", "Mar 25", "Mar 26", "Mar 27", "Mar 28", "Mar 29", "Mar 30"];
const hours = Array.from({ length: 12 }, (_, i) => `${(i + 8).toString().padStart(2, "0")}:00`);

const events: CalendarEvent[] = [
  {
    id: "1",
    title: "Pipeline Review — Q1 Targets",
    date: "Mar 24",
    startTime: "09:00",
    endTime: "10:00",
    type: "internal",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "Alex Kim", avatar: "AK", role: "team" },
      { name: "Nina Patel", avatar: "NP", role: "team" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/abc-defg-hij",
    description: "Weekly pipeline review to track Q1 sales targets and blockers.",
    color: "amber",
  },
  {
    id: "2",
    title: "Demo — TechCorp Enterprise Plan",
    date: "Mar 24",
    startTime: "11:00",
    endTime: "12:00",
    type: "demo",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "Sarah Chen", avatar: "SC", role: "client" },
      { name: "Mike Ross", avatar: "MR", role: "client" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/xyz-uvwx-rst",
    description: "Product demo of Enterprise features for TechCorp.",
    color: "purple",
  },
  {
    id: "3",
    title: "Follow-up Call — GlobalTrade",
    date: "Mar 24",
    startTime: "14:00",
    endTime: "14:30",
    type: "follow-up",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "James Wilson", avatar: "JW", role: "client" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/fol-lowu-pcl",
    description: "Follow up on proposal sent last week.",
    color: "cyan",
  },
  {
    id: "4",
    title: "Team Standup",
    date: "Mar 25",
    startTime: "09:00",
    endTime: "09:30",
    type: "internal",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "Alex Kim", avatar: "AK", role: "team" },
      { name: "Nina Patel", avatar: "NP", role: "team" },
      { name: "Tom Lee", avatar: "TL", role: "team" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/std-upda-ily",
    description: "Daily standup to sync on priorities.",
    color: "amber",
  },
  {
    id: "5",
    title: "Client Onboarding — Sakura Systems",
    date: "Mar 25",
    startTime: "10:00",
    endTime: "11:30",
    type: "meeting",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "Nina Patel", avatar: "NP", role: "team" },
      { name: "Yuki Tanaka", avatar: "YT", role: "client" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/onb-oard-skr",
    description: "Kickoff onboarding session for Sakura Systems.",
    color: "blue",
  },
  {
    id: "6",
    title: "Sales Call — NextGen AI",
    date: "Mar 26",
    startTime: "13:00",
    endTime: "13:45",
    type: "call",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "David Park", avatar: "DP", role: "client" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/sal-esca-nxt",
    description: "Discovery call to discuss API integration needs.",
    color: "green",
  },
  {
    id: "7",
    title: "Contract Review — EuroFinance",
    date: "Mar 26",
    startTime: "15:00",
    endTime: "16:00",
    type: "meeting",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "Alex Kim", avatar: "AK", role: "team" },
      { name: "Anna Müller", avatar: "AM", role: "client" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/con-trac-rev",
    description: "Review and finalize Enterprise contract terms.",
    color: "blue",
  },
  {
    id: "8",
    title: "Quarterly Business Review",
    date: "Mar 27",
    startTime: "10:00",
    endTime: "11:30",
    type: "internal",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "Alex Kim", avatar: "AK", role: "team" },
      { name: "Nina Patel", avatar: "NP", role: "team" },
      { name: "Tom Lee", avatar: "TL", role: "team" },
    ],
    location: "Conference Room A",
    meetLink: "meet.google.com/qbr-revi-ews",
    description: "Q1 performance review and Q2 planning.",
    color: "amber",
  },
  {
    id: "9",
    title: "Demo — BKK Digital",
    date: "Mar 28",
    startTime: "11:00",
    endTime: "12:00",
    type: "demo",
    attendees: [
      { name: "You", avatar: "Y", role: "team" },
      { name: "Somchai Prasert", avatar: "SP", role: "client" },
    ],
    location: "Google Meet",
    meetLink: "meet.google.com/dem-obkk-dig",
    description: "Product demo for BKK Digital team.",
    color: "purple",
  },
];

export default function SchedulePage() {
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(events[0]);
  const [showNewEvent, setShowNewEvent] = useState(false);

  const todayEvents = events.filter((e) => e.date === "Mar 24");
  const upcomingEvents = events.filter((e) => e.date !== "Mar 24");

  const getEventPosition = (startTime: string) => {
    const [h] = startTime.split(":").map(Number);
    return (h - 8) * 64;
  };

  const getEventHeight = (startTime: string, endTime: string) => {
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    return ((eh * 60 + em - (sh * 60 + sm)) / 60) * 64;
  };

  const getDayIndex = (date: string) => weekDates.indexOf(date);

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Schedule</h1>
          <p className="text-sm text-muted-foreground">
            Manage meetings with your team and clients via Google Calendar
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground border border-border hover:bg-secondary transition-colors">
            <Filter className="w-4 h-4" />
            Filter
          </button>
          <button
            onClick={() => setShowNewEvent(!showNewEvent)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Schedule Meeting
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {[
          { label: "Today's Meetings", value: todayEvents.length.toString(), icon: Calendar, color: "text-blue-400" },
          { label: "This Week", value: events.length.toString(), icon: Clock, color: "text-green-400" },
          { label: "With Clients", value: events.filter((e) => e.attendees.some((a) => a.role === "client")).length.toString(), icon: Users, color: "text-purple-400" },
          { label: "Google Meet", value: events.filter((e) => e.location.includes("Google")).length.toString(), icon: Video, color: "text-amber-400" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">{kpi.label}</span>
                <Icon className={cn("w-4 h-4", kpi.color)} />
              </div>
              <p className="text-2xl font-bold text-foreground">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="flex flex-1 gap-4 min-h-0">
        {/* Calendar Grid */}
        <div className="flex-1 rounded-xl border border-border bg-card flex flex-col overflow-hidden">
          {/* Calendar Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-3">
              <button className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="text-sm font-semibold text-foreground">March 24 – 30, 2026</h2>
              <button className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-secondary">
              {(["day", "week", "month"] as ViewMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    "px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors",
                    viewMode === mode
                      ? "bg-brand-600 text-white"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Week Day Headers */}
          <div className="grid grid-cols-7 border-b border-border">
            {weekDays.map((day, i) => (
              <div
                key={day}
                className={cn(
                  "px-2 py-2 text-center border-r border-border last:border-r-0",
                  i === 0 && "bg-brand-600/5"
                )}
              >
                <p className="text-xs text-muted-foreground">{day.slice(0, 3)}</p>
                <p
                  className={cn(
                    "text-sm font-semibold mt-0.5",
                    i === 0 ? "text-brand-400" : "text-foreground"
                  )}
                >
                  {weekDates[i]?.split(" ")[1]}
                </p>
              </div>
            ))}
          </div>

          {/* Time Grid */}
          <div className="flex-1 overflow-y-auto relative">
            <div className="relative" style={{ minHeight: hours.length * 64 }}>
              {/* Hour Lines */}
              {hours.map((hour, i) => (
                <div
                  key={hour}
                  className="absolute w-full flex border-b border-border/30"
                  style={{ top: i * 64, height: 64 }}
                >
                  <div className="w-16 flex-shrink-0 px-2 py-1 text-xs text-muted-foreground text-right pr-3">
                    {hour}
                  </div>
                  <div className="flex-1 grid grid-cols-7">
                    {weekDays.map((day, di) => (
                      <div
                        key={day}
                        className={cn(
                          "border-r border-border/30 last:border-r-0",
                          di === 0 && "bg-brand-600/5"
                        )}
                      />
                    ))}
                  </div>
                </div>
              ))}

              {/* Events */}
              {events.map((event) => {
                const dayIdx = getDayIndex(event.date);
                if (dayIdx < 0) return null;
                const top = getEventPosition(event.startTime);
                const height = getEventHeight(event.startTime, event.endTime);
                const tc = typeConfig[event.type];
                const colWidth = `calc((100% - 64px) / 7)`;
                const left = `calc(64px + ${dayIdx} * ${colWidth})`;

                return (
                  <button
                    key={event.id}
                    onClick={() => setSelectedEvent(event)}
                    className={cn(
                      "absolute rounded-lg border px-2 py-1.5 text-left transition-all hover:scale-[1.02] hover:shadow-lg cursor-pointer z-10",
                      tc.bg,
                      selectedEvent?.id === event.id && "ring-2 ring-brand-500"
                    )}
                    style={{
                      top: top + 2,
                      height: height - 4,
                      left,
                      width: `calc(${colWidth} - 8px)`,
                      marginLeft: 4,
                    }}
                  >
                    <p className={cn("text-xs font-semibold truncate", tc.color)}>{event.title}</p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {event.startTime} – {event.endTime}
                    </p>
                    {height > 50 && (
                      <div className="flex items-center gap-1 mt-1">
                        {event.attendees.slice(0, 3).map((a) => (
                          <div
                            key={a.name}
                            className="w-5 h-5 rounded-full bg-secondary flex items-center justify-center text-[10px] text-muted-foreground border border-border"
                          >
                            {a.avatar}
                          </div>
                        ))}
                        {event.attendees.length > 3 && (
                          <span className="text-[10px] text-muted-foreground">
                            +{event.attendees.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Side Panel: Event Details */}
        <div className="w-80 flex-shrink-0 rounded-xl border border-border bg-card flex flex-col overflow-hidden hidden lg:flex">
          {selectedEvent ? (
            <div className="flex-1 overflow-y-auto">
              {/* Event Header */}
              <div className={cn("p-4 border-b border-border", typeConfig[selectedEvent.type].bg)}>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded text-xs font-medium",
                      typeConfig[selectedEvent.type].color
                    )}
                  >
                    {typeConfig[selectedEvent.type].label}
                  </span>
                  <button className="p-1 rounded text-muted-foreground hover:text-foreground">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-base font-semibold text-foreground">{selectedEvent.title}</h3>
              </div>

              <div className="p-4 space-y-5">
                {/* Date & Time */}
                <div className="flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{selectedEvent.date}, 2026</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedEvent.startTime} – {selectedEvent.endTime}
                    </p>
                  </div>
                </div>

                {/* Location / Meet Link */}
                <div className="flex items-start gap-3">
                  <Video className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{selectedEvent.location}</p>
                    <button className="flex items-center gap-1 text-xs text-brand-400 hover:underline mt-0.5">
                      <ExternalLink className="w-3 h-3" />
                      Join {selectedEvent.meetLink}
                    </button>
                  </div>
                </div>

                {/* Description */}
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <p className="text-sm text-muted-foreground">{selectedEvent.description}</p>
                </div>

                {/* Attendees */}
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">
                    Attendees ({selectedEvent.attendees.length})
                  </h4>
                  <div className="space-y-2">
                    {selectedEvent.attendees.map((attendee) => (
                      <div key={attendee.name} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-brand-600/20 flex items-center justify-center text-xs font-medium text-brand-400">
                          {attendee.avatar}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground">{attendee.name}</p>
                        </div>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded text-xs font-medium",
                            attendee.role === "client"
                              ? "bg-purple-500/20 text-purple-400"
                              : "bg-blue-500/20 text-blue-400"
                          )}
                        >
                          {attendee.role === "client" ? "Client" : "Team"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-2 pt-2">
                  <button className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 transition-colors">
                    <Video className="w-4 h-4" />
                    Join Google Meet
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm text-muted-foreground border border-border hover:bg-secondary transition-colors">
                      <Bell className="w-3.5 h-3.5" />
                      Remind
                    </button>
                    <button className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm text-muted-foreground border border-border hover:bg-secondary transition-colors">
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open in Cal
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Select an event to view details</p>
              </div>
            </div>
          )}

          {/* Upcoming Events */}
          <div className="border-t border-border p-4">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">
              Upcoming This Week
            </h4>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {upcomingEvents.slice(0, 5).map((event) => {
                const tc = typeConfig[event.type];
                return (
                  <button
                    key={event.id}
                    onClick={() => setSelectedEvent(event)}
                    className={cn(
                      "w-full flex items-center gap-3 p-2 rounded-lg text-left hover:bg-secondary/50 transition-colors",
                      selectedEvent?.id === event.id && "bg-secondary"
                    )}
                  >
                    <div className={cn("w-1 h-8 rounded-full", tc.bg.split(" ")[0])} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {event.date} · {event.startTime}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* New Meeting Modal */}
      {showNewEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-foreground">Schedule New Meeting</h2>
              <button
                onClick={() => setShowNewEvent(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Title</label>
                <input
                  type="text"
                  placeholder="Meeting title..."
                  className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground placeholder-muted-foreground outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Date</label>
                  <input
                    type="date"
                    defaultValue="2026-03-25"
                    className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Type</label>
                  <select className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground outline-none focus:ring-2 focus:ring-brand-500">
                    <option>Meeting</option>
                    <option>Call</option>
                    <option>Demo</option>
                    <option>Internal</option>
                    <option>Follow-up</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Start Time</label>
                  <input
                    type="time"
                    defaultValue="10:00"
                    className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">End Time</label>
                  <input
                    type="time"
                    defaultValue="11:00"
                    className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Attendees (Team & Clients)
                </label>
                <input
                  type="text"
                  placeholder="Search team members or clients..."
                  className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground placeholder-muted-foreground outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
                <textarea
                  rows={3}
                  placeholder="Meeting agenda or notes..."
                  className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-sm text-foreground placeholder-muted-foreground outline-none resize-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <Video className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-blue-400">Google Meet link will be auto-generated</span>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setShowNewEvent(false)}
                  className="flex-1 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground border border-border hover:bg-secondary transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowNewEvent(false)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  Create & Send Invite
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
