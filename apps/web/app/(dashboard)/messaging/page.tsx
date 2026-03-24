"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  Mail,
  MessageCircle,
  Facebook,
  Globe,
  Search,
  Send,
  Paperclip,
  MoreVertical,
  Phone,
  Video,
  Star,
  Archive,
  Clock,
  CheckCheck,
  Circle,
  Filter,
} from "lucide-react";

type Channel = "all" | "gmail" | "whatsapp" | "lineoa" | "facebook" | "webform";

interface Conversation {
  id: string;
  contactName: string;
  company: string;
  avatar: string;
  channel: Exclude<Channel, "all">;
  lastMessage: string;
  timestamp: string;
  unread: boolean;
  unreadCount: number;
  status: "online" | "offline" | "away";
}

interface Message {
  id: string;
  sender: "contact" | "agent";
  text: string;
  timestamp: string;
  read: boolean;
  channel: Exclude<Channel, "all">;
}

const channelConfig: Record<Exclude<Channel, "all">, { label: string; color: string; bg: string; icon: typeof Mail }> = {
  gmail: { label: "Gmail", color: "text-red-400", bg: "bg-red-500/10", icon: Mail },
  whatsapp: { label: "WhatsApp", color: "text-green-400", bg: "bg-green-500/10", icon: MessageCircle },
  lineoa: { label: "LINE OA", color: "text-emerald-400", bg: "bg-emerald-500/10", icon: MessageCircle },
  facebook: { label: "Facebook", color: "text-blue-400", bg: "bg-blue-500/10", icon: Facebook },
  webform: { label: "Web Form", color: "text-purple-400", bg: "bg-purple-500/10", icon: Globe },
};

const conversations: Conversation[] = [
  { id: "1", contactName: "Sarah Chen", company: "TechVision Inc.", avatar: "SC", channel: "gmail", lastMessage: "Thanks for the proposal, I'll review it with my team...", timestamp: "2m ago", unread: true, unreadCount: 3, status: "online" },
  { id: "2", contactName: "Marcus Johnson", company: "GrowthLabs", avatar: "MJ", channel: "whatsapp", lastMessage: "Can we schedule a demo for next Tuesday?", timestamp: "15m ago", unread: true, unreadCount: 1, status: "online" },
  { id: "3", contactName: "Yuki Tanaka", company: "Sakura Digital", avatar: "YT", channel: "lineoa", lastMessage: "LINE OA integration looks great!", timestamp: "1h ago", unread: false, unreadCount: 0, status: "away" },
  { id: "4", contactName: "Emma Williams", company: "CloudBase Co.", avatar: "EW", channel: "facebook", lastMessage: "We saw your ad and are interested in learning more...", timestamp: "2h ago", unread: true, unreadCount: 2, status: "offline" },
  { id: "5", contactName: "David Park", company: "NextGen Solutions", avatar: "DP", channel: "webform", lastMessage: "Submitted contact form: Enterprise plan inquiry", timestamp: "3h ago", unread: true, unreadCount: 1, status: "offline" },
  { id: "6", contactName: "Lisa Rodriguez", company: "FinEdge Capital", avatar: "LR", channel: "gmail", lastMessage: "Following up on our last call regarding pricing...", timestamp: "4h ago", unread: false, unreadCount: 0, status: "online" },
  { id: "7", contactName: "James Lee", company: "DataStream AI", avatar: "JL", channel: "whatsapp", lastMessage: "The contract looks good. Let me get legal to sign off.", timestamp: "5h ago", unread: false, unreadCount: 0, status: "offline" },
  { id: "8", contactName: "Priya Sharma", company: "InnovateTech", avatar: "PS", channel: "facebook", lastMessage: "Could you share the case study you mentioned?", timestamp: "1d ago", unread: false, unreadCount: 0, status: "away" },
];

const mockMessages: Message[] = [
  { id: "m1", sender: "contact", text: "Hi there! I received your proposal yesterday.", timestamp: "10:30 AM", read: true, channel: "gmail" },
  { id: "m2", sender: "contact", text: "I've shared it with my CTO and we're very interested in the enterprise package.", timestamp: "10:31 AM", read: true, channel: "gmail" },
  { id: "m3", sender: "agent", text: "Great to hear, Sarah! Happy to answer any questions your team might have.", timestamp: "10:45 AM", read: true, channel: "gmail" },
  { id: "m4", sender: "agent", text: "I can also arrange a technical deep-dive session with our engineering lead if that would be helpful.", timestamp: "10:46 AM", read: true, channel: "gmail" },
  { id: "m5", sender: "contact", text: "That would be perfect! We have a few questions about the API rate limits and the data migration process.", timestamp: "11:00 AM", read: true, channel: "gmail" },
  { id: "m6", sender: "contact", text: "Thanks for the proposal, I'll review it with my team and get back to you by end of week.", timestamp: "11:02 AM", read: true, channel: "gmail" },
  { id: "m7", sender: "agent", text: "Sounds good! I'll send over some additional documentation about our API capabilities and migration toolkit.", timestamp: "11:15 AM", read: true, channel: "gmail" },
];

export default function MessagingPage() {
  const [activeChannel, setActiveChannel] = useState<Channel>("all");
  const [selectedConversation, setSelectedConversation] = useState<string>("1");
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredConversations = conversations.filter((c) => {
    const matchesChannel = activeChannel === "all" || c.channel === activeChannel;
    const matchesSearch =
      searchQuery === "" ||
      c.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.company.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesChannel && matchesSearch;
  });

  const selectedContact = conversations.find((c) => c.id === selectedConversation);
  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  const channelCounts = conversations.reduce<Record<string, number>>((acc, c) => {
    acc[c.channel] = (acc[c.channel] || 0) + (c.unread ? 1 : 0);
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Messaging Hub</h2>
          <p className="text-sm text-muted-foreground">
            Centralized inbox across all channels
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-500/10 text-red-400">
            {totalUnread} unread
          </span>
        </div>
      </div>

      {/* Channel tabs */}
      <div className="flex items-center gap-1 mb-4 p-1 rounded-lg bg-card border border-border overflow-x-auto">
        <button
          onClick={() => setActiveChannel("all")}
          className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
            activeChannel === "all"
              ? "bg-brand-600 text-white"
              : "text-muted-foreground hover:text-foreground hover:bg-secondary"
          )}
        >
          All Channels
          {totalUnread > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-xs bg-red-500 text-white">
              {totalUnread}
            </span>
          )}
        </button>
        {(Object.entries(channelConfig) as [Exclude<Channel, "all">, typeof channelConfig.gmail][]).map(
          ([key, config]) => {
            const Icon = config.icon;
            const count = channelCounts[key] || 0;
            return (
              <button
                key={key}
                onClick={() => setActiveChannel(key)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
                  activeChannel === key
                    ? "bg-brand-600 text-white"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                <Icon className="w-4 h-4" />
                {config.label}
                {count > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-xs bg-red-500 text-white">
                    {count}
                  </span>
                )}
              </button>
            );
          }
        )}
      </div>

      {/* Main messaging area */}
      <div className="flex flex-1 rounded-xl border border-border bg-card overflow-hidden min-h-0">
        {/* Conversation list */}
        <div className="w-80 flex-shrink-0 border-r border-border flex flex-col">
          {/* Search */}
          <div className="p-3 border-b border-border">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary border border-border">
              <Search className="w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none flex-1"
              />
              <Filter className="w-4 h-4 text-muted-foreground cursor-pointer hover:text-foreground" />
            </div>
          </div>

          {/* Conversations */}
          <div className="flex-1 overflow-y-auto">
            {filteredConversations.map((conv) => {
              const config = channelConfig[conv.channel];
              const Icon = config.icon;
              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv.id)}
                  className={cn(
                    "w-full flex items-start gap-3 p-3 text-left transition-colors border-b border-border/50",
                    selectedConversation === conv.id
                      ? "bg-brand-600/10 border-l-2 border-l-brand-600"
                      : "hover:bg-secondary/50"
                  )}
                >
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <div className="w-10 h-10 rounded-full bg-brand-600/20 flex items-center justify-center text-sm font-medium text-brand-400">
                      {conv.avatar}
                    </div>
                    <div
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card",
                        conv.status === "online" && "bg-green-500",
                        conv.status === "away" && "bg-yellow-500",
                        conv.status === "offline" && "bg-slate-500"
                      )}
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-sm truncate",
                          conv.unread
                            ? "font-semibold text-foreground"
                            : "font-medium text-foreground"
                        )}
                      >
                        {conv.contactName}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {conv.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {conv.company}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <p
                        className={cn(
                          "text-xs truncate flex-1",
                          conv.unread
                            ? "text-foreground font-medium"
                            : "text-muted-foreground"
                        )}
                      >
                        {conv.lastMessage}
                      </p>
                      <div className="flex items-center gap-1.5 ml-2">
                        <span className={cn("p-1 rounded", config.bg)}>
                          <Icon className={cn("w-3 h-3", config.color)} />
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-brand-600 text-white text-xs">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col min-w-0">
          {selectedContact ? (
            <>
              {/* Chat header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-brand-600/20 flex items-center justify-center text-sm font-medium text-brand-400">
                      {selectedContact.avatar}
                    </div>
                    <div
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card",
                        selectedContact.status === "online" && "bg-green-500",
                        selectedContact.status === "away" && "bg-yellow-500",
                        selectedContact.status === "offline" && "bg-slate-500"
                      )}
                    />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {selectedContact.contactName}
                    </h3>
                    <div className="flex items-center gap-2">
                      <p className="text-xs text-muted-foreground">
                        {selectedContact.company}
                      </p>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs",
                          channelConfig[selectedContact.channel].bg,
                          channelConfig[selectedContact.channel].color
                        )}
                      >
                        {channelConfig[selectedContact.channel].label}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    <Phone className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    <Video className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    <Star className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    <Archive className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="flex items-center justify-center">
                  <span className="px-3 py-1 rounded-full text-xs text-muted-foreground bg-secondary">
                    Today
                  </span>
                </div>
                {mockMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex",
                      msg.sender === "agent" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[70%] rounded-2xl px-4 py-2.5",
                        msg.sender === "agent"
                          ? "bg-brand-600 text-white rounded-br-md"
                          : "bg-secondary text-foreground rounded-bl-md"
                      )}
                    >
                      <p className="text-sm">{msg.text}</p>
                      <div
                        className={cn(
                          "flex items-center justify-end gap-1 mt-1",
                          msg.sender === "agent"
                            ? "text-white/60"
                            : "text-muted-foreground"
                        )}
                      >
                        <span className="text-xs">{msg.timestamp}</span>
                        {msg.sender === "agent" && (
                          <CheckCheck className="w-3 h-3" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Message input */}
              <div className="p-4 border-t border-border">
                <div className="flex items-end gap-2">
                  <button className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <div className="flex-1 rounded-xl border border-border bg-secondary px-4 py-2.5">
                    <textarea
                      placeholder="Type a message..."
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      rows={1}
                      className="w-full bg-transparent text-sm text-foreground placeholder-muted-foreground outline-none resize-none"
                    />
                  </div>
                  <button className="p-2.5 rounded-xl bg-brand-600 text-white hover:bg-brand-700 transition-colors">
                    <Send className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex items-center gap-3 mt-2 px-2">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Responding via {selectedContact ? channelConfig[selectedContact.channel].label : ""}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">
                  Select a conversation to start messaging
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Contact details panel */}
        {selectedContact && (
          <div className="w-64 flex-shrink-0 border-l border-border p-4 hidden xl:block overflow-y-auto">
            <div className="text-center mb-4">
              <div className="w-16 h-16 rounded-full bg-brand-600/20 flex items-center justify-center text-lg font-semibold text-brand-400 mx-auto mb-2">
                {selectedContact.avatar}
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                {selectedContact.contactName}
              </h3>
              <p className="text-xs text-muted-foreground">
                {selectedContact.company}
              </p>
              <div
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs mt-2",
                  selectedContact.status === "online" && "bg-green-500/10 text-green-400",
                  selectedContact.status === "away" && "bg-yellow-500/10 text-yellow-400",
                  selectedContact.status === "offline" && "bg-slate-500/10 text-slate-400"
                )}
              >
                <Circle className="w-2 h-2 fill-current" />
                {selectedContact.status === "online"
                  ? "Online"
                  : selectedContact.status === "away"
                  ? "Away"
                  : "Offline"}
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Channel
                </p>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "p-1.5 rounded",
                      channelConfig[selectedContact.channel].bg
                    )}
                  >
                    {(() => {
                      const Icon = channelConfig[selectedContact.channel].icon;
                      return (
                        <Icon
                          className={cn(
                            "w-3.5 h-3.5",
                            channelConfig[selectedContact.channel].color
                          )}
                        />
                      );
                    })()}
                  </span>
                  <span className="text-sm text-foreground">
                    {channelConfig[selectedContact.channel].label}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Deal Stage
                </p>
                <span className="text-sm text-foreground">Proposal Sent</span>
              </div>

              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Deal Value
                </p>
                <span className="text-sm font-semibold text-emerald-400">
                  $24,500
                </span>
              </div>

              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Last Activity
                </p>
                <span className="text-sm text-foreground">Today, 11:15 AM</span>
              </div>

              <div className="p-3 rounded-lg bg-secondary">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Quick Actions
                </p>
                <div className="space-y-1.5">
                  <button className="w-full text-left text-xs px-2.5 py-1.5 rounded-md text-foreground hover:bg-card transition-colors">
                    View Contact Profile
                  </button>
                  <button className="w-full text-left text-xs px-2.5 py-1.5 rounded-md text-foreground hover:bg-card transition-colors">
                    View Deal Details
                  </button>
                  <button className="w-full text-left text-xs px-2.5 py-1.5 rounded-md text-foreground hover:bg-card transition-colors">
                    Schedule Meeting
                  </button>
                  <button className="w-full text-left text-xs px-2.5 py-1.5 rounded-md text-foreground hover:bg-card transition-colors">
                    Add Note
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
