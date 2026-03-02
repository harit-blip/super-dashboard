"use client";

import { useState } from "react";
import { Save, Building2, Globe, Banknote, Key, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTenantStore } from "@/stores/tenant-store";
import { api } from "@/lib/trpc";

interface TenantSettings {
  name: string;
  timezone: string;
  currency: string;
  domain: string;
  pixelId: string;
  apiKey: string;
}

const timezones = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Australia/Sydney",
];

const currencies = [
  { code: "USD", label: "US Dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British Pound" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "JPY", label: "Japanese Yen" },
];

export default function SettingsPage() {
  const { currentTenant } = useTenantStore();
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [settings, setSettings] = useState<TenantSettings>({
    name: currentTenant?.name ?? "My Organization",
    timezone: currentTenant?.timezone ?? "America/New_York",
    currency: currentTenant?.currency ?? "USD",
    domain: "app.attribridge.com",
    pixelId: "px_ab_8f3k2j1m9n4p",
    apiKey: "sk_live_••••••••••••••••••••",
  });

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // In production, this would call tRPC mutation
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (field: keyof TenantSettings, value: string) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      {/* General Settings */}
      <div className="bg-card rounded-xl border">
        <div className="p-6 border-b border-border">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-400" />
            General Settings
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure your organization settings
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Organization Name */}
          <div>
            <label
              htmlFor="org-name"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              Organization Name
            </label>
            <input
              id="org-name"
              type="text"
              value={settings.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-secondary text-foreground text-sm border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>

          {/* Timezone */}
          <div>
            <label
              htmlFor="timezone"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              <Globe className="w-3.5 h-3.5 inline mr-1.5" />
              Timezone
            </label>
            <select
              id="timezone"
              value={settings.timezone}
              onChange={(e) => handleChange("timezone", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-secondary text-foreground text-sm border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            >
              {timezones.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground mt-1">
              All reporting data will be displayed in this timezone
            </p>
          </div>

          {/* Currency */}
          <div>
            <label
              htmlFor="currency"
              className="block text-sm font-medium text-foreground mb-1.5"
            >
              <Banknote className="w-3.5 h-3.5 inline mr-1.5" />
              Currency
            </label>
            <select
              id="currency"
              value={settings.currency}
              onChange={(e) => handleChange("currency", e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-secondary text-foreground text-sm border border-border focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} - {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* API Configuration */}
      <div className="bg-card rounded-xl border">
        <div className="p-6 border-b border-border">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Key className="w-4 h-4 text-brand-400" />
            API Configuration
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Your pixel ID and API keys for integration
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Pixel ID */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Pixel ID
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.pixelId}
                readOnly
                className="flex-1 px-3 py-2 rounded-lg bg-muted text-muted-foreground text-sm border border-border font-mono"
              />
              <button
                onClick={() => navigator.clipboard.writeText(settings.pixelId)}
                className="px-3 py-2 rounded-lg bg-secondary text-foreground text-sm hover:bg-secondary/80 transition-colors"
              >
                Copy
              </button>
            </div>
          </div>

          {/* API Key */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              API Key
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.apiKey}
                readOnly
                className="flex-1 px-3 py-2 rounded-lg bg-muted text-muted-foreground text-sm border border-border font-mono"
              />
              <button className="px-3 py-2 rounded-lg bg-secondary text-foreground text-sm hover:bg-secondary/80 transition-colors">
                Regenerate
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-400" />
              Keep your API key secret. Never expose it in client-side code.
            </p>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="text-sm text-emerald-400">Settings saved successfully</span>
        )}
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
            "bg-brand-600 text-white hover:bg-brand-700",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          <Save className="w-4 h-4" />
          {isSaving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
