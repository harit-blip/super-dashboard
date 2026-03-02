"use client";

import { useState } from "react";
import {
  Plug,
  CheckCircle,
  XCircle,
  RefreshCw,
  Clock,
  ExternalLink,
  Copy,
  ChevronDown,
  ChevronRight,
  Code,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/trpc";

interface Integration {
  id: string;
  platform: string;
  label: string;
  description: string;
  icon: string;
  color: string;
  connected: boolean;
  lastSync: string | null;
  syncStatus: "synced" | "syncing" | "error" | "never";
  accountName?: string;
}

const placeholderIntegrations: Integration[] = [
  {
    id: "meta",
    platform: "meta",
    label: "Meta Ads",
    description: "Connect your Meta Business Suite to import ad campaigns, spend, and conversion data from Facebook and Instagram.",
    icon: "M",
    color: "bg-blue-600",
    connected: true,
    lastSync: "5 min ago",
    syncStatus: "synced",
    accountName: "AttriBridge Inc.",
  },
  {
    id: "google",
    platform: "google",
    label: "Google Ads",
    description: "Import campaign data from Google Ads including Search, Display, Shopping, and Performance Max campaigns.",
    icon: "G",
    color: "bg-emerald-600",
    connected: true,
    lastSync: "12 min ago",
    syncStatus: "synced",
    accountName: "AttriBridge Marketing",
  },
  {
    id: "tiktok",
    platform: "tiktok",
    label: "TikTok Ads",
    description: "Connect TikTok Ads Manager to track video ad performance, creative analytics, and audience insights.",
    icon: "T",
    color: "bg-pink-600",
    connected: false,
    lastSync: null,
    syncStatus: "never",
  },
];

const syncStatusConfig = {
  synced: { icon: CheckCircle, color: "text-emerald-400", label: "Synced" },
  syncing: { icon: RefreshCw, color: "text-brand-400", label: "Syncing..." },
  error: { icon: XCircle, color: "text-red-400", label: "Error" },
  never: { icon: Clock, color: "text-muted-foreground", label: "Not connected" },
};

const pixelSnippet = `<!-- AttriBridge Pixel -->
<script>
  !function(a,t,r,i,b){a.AttriBridge=b;a[b]=a[b]||function(){
  (a[b].q=a[b].q||[]).push(arguments)};var s=t.createElement(r);
  s.async=1;s.src=i;var f=t.getElementsByTagName(r)[0];
  f.parentNode.insertBefore(s,f)}(window,document,'script',
  'https://cdn.attribridge.com/pixel.js','ab');
  ab('init', 'YOUR_PIXEL_ID');
  ab('track', 'PageView');
</script>`;

const conversionSnippet = `// Track a conversion event
ab('track', 'Purchase', {
  revenue: 99.99,
  currency: 'USD',
  order_id: 'ORD-12345',
  items: [
    { id: 'SKU-001', name: 'Product', price: 99.99, qty: 1 }
  ]
});`;

export default function IntegrationsPage() {
  const [showPixelGuide, setShowPixelGuide] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const integrationsQuery = api.integrations.list.useQuery(undefined, {
    placeholderData: placeholderIntegrations,
  });

  const integrations = integrationsQuery.data ?? placeholderIntegrations;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(id);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  const handleConnect = (platformId: string) => {
    // In production, this would initiate OAuth flow
    console.log("Connecting to:", platformId);
  };

  const handleDisconnect = (platformId: string) => {
    // In production, this would revoke OAuth tokens
    console.log("Disconnecting:", platformId);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Platform Cards */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Ad Platforms</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Connect your advertising platforms to import campaign data
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {integrations.map((integration) => {
            const status = syncStatusConfig[integration.syncStatus];
            const StatusIcon = status.icon;
            return (
              <div
                key={integration.id}
                className={cn(
                  "bg-card rounded-xl border p-6 transition-all",
                  integration.connected
                    ? "border-border"
                    : "border-dashed border-border/50"
                )}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-lg", integration.color)}>
                      {integration.icon}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{integration.label}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <StatusIcon className={cn("w-3.5 h-3.5", status.color, integration.syncStatus === "syncing" && "animate-spin")} />
                        <span className={cn("text-xs", status.color)}>{status.label}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground mb-4 line-clamp-2">
                  {integration.description}
                </p>

                {integration.connected && integration.accountName && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-4 p-2 bg-muted/50 rounded-lg">
                    <span>Account: {integration.accountName}</span>
                    {integration.lastSync && <span>Last sync: {integration.lastSync}</span>}
                  </div>
                )}

                <div className="flex gap-2">
                  {integration.connected ? (
                    <>
                      <button className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-secondary text-foreground hover:bg-secondary/80 transition-colors">
                        <RefreshCw className="w-3.5 h-3.5" />
                        Sync Now
                      </button>
                      <button
                        onClick={() => handleDisconnect(integration.id)}
                        className="px-3 py-2 rounded-lg text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        Disconnect
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => handleConnect(integration.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-brand-600 text-white hover:bg-brand-700 transition-colors"
                    >
                      <Plug className="w-3.5 h-3.5" />
                      Connect
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pixel Setup Guide */}
      <div className="bg-card rounded-xl border">
        <button
          onClick={() => setShowPixelGuide(!showPixelGuide)}
          className="w-full flex items-center justify-between p-6 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-brand-600/10">
              <Code className="w-5 h-5 text-brand-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">Pixel Setup Guide</h2>
              <p className="text-sm text-muted-foreground">
                Install the AttriBridge tracking pixel on your website
              </p>
            </div>
          </div>
          <ChevronDown className={cn("w-5 h-5 text-muted-foreground transition-transform", showPixelGuide && "rotate-180")} />
        </button>

        {showPixelGuide && (
          <div className="px-6 pb-6 space-y-6 border-t border-border pt-4">
            {/* Step 1: Base Pixel */}
            <div>
              <h3 className="text-sm font-medium text-foreground mb-2">
                Step 1: Add the base pixel to your website
              </h3>
              <p className="text-xs text-muted-foreground mb-3">
                Add this code snippet to the &lt;head&gt; section of every page on your website.
              </p>
              <div className="relative">
                <pre className="bg-slate-950 rounded-lg p-4 text-xs text-slate-300 overflow-x-auto">
                  <code>{pixelSnippet}</code>
                </pre>
                <button
                  onClick={() => handleCopy(pixelSnippet, "pixel")}
                  className="absolute top-3 right-3 p-1.5 rounded-md bg-slate-800 text-slate-400 hover:text-white transition-colors"
                >
                  {copiedSnippet === "pixel" ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Step 2: Conversion Tracking */}
            <div>
              <h3 className="text-sm font-medium text-foreground mb-2">
                Step 2: Track conversion events
              </h3>
              <p className="text-xs text-muted-foreground mb-3">
                Add conversion tracking on your checkout or confirmation pages.
              </p>
              <div className="relative">
                <pre className="bg-slate-950 rounded-lg p-4 text-xs text-slate-300 overflow-x-auto">
                  <code>{conversionSnippet}</code>
                </pre>
                <button
                  onClick={() => handleCopy(conversionSnippet, "conversion")}
                  className="absolute top-3 right-3 p-1.5 rounded-md bg-slate-800 text-slate-400 hover:text-white transition-colors"
                >
                  {copiedSnippet === "conversion" ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Step 3: Verify */}
            <div className="flex items-start gap-3 p-4 bg-brand-600/5 border border-brand-500/20 rounded-lg">
              <CheckCircle className="w-5 h-5 text-brand-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-medium text-foreground">Step 3: Verify installation</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  After installing the pixel, visit your website and check the Events tab in your browser DevTools
                  for AttriBridge network requests. You can also use the AttriBridge Pixel Helper browser extension.
                </p>
                <a href="#" className="inline-flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300 mt-2 transition-colors">
                  View pixel documentation
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
