"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { refreshPublicMetadata } from "./actions";

type Settings = {
  site_title: string;
  tagline: string;
  accent_color: string;
  show_email: boolean;
};

const defaults: Settings = {
  site_title: "Oko Victor Portfolio",
  tagline: "Aspiring backend developer learning Python and Go.",
  accent_color: "#9333ea",
  show_email: true,
};

export default function SettingsManager({
  initialSettings,
  initialLoadError,
}: {
  initialSettings: Partial<Settings> | null;
  initialLoadError: boolean;
}) {
  const [settings, setSettings] = useState<Settings>({
    ...defaults,
    ...(initialSettings ?? {}),
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const normalized = {
      ...settings,
      site_title: settings.site_title.trim(),
      tagline: settings.tagline.trim(),
      accent_color: settings.accent_color.trim(),
    };

    if (!normalized.site_title || !normalized.tagline) {
      setMessage("Enter a website title and tagline.");
      return;
    }
    if (!/^#[\da-f]{6}$/i.test(normalized.accent_color)) {
      setMessage("Choose a valid six-digit hex colour.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.from("site_settings").upsert(
        {
          id: 1,
          ...normalized,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      ).select("id").maybeSingle();

      if (error || !data) {
        setMessage("Could not save settings. Apply the portfolio settings migration and check its RLS policies.");
        return;
      }

      setSettings(normalized);
      const metadataRefreshed = await refreshPublicMetadata();
      setMessage(
        metadataRefreshed
          ? "Website settings saved successfully."
          : "Settings were saved, but the public page may need a refresh."
      );
    } catch {
      setMessage("Could not save settings. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={saveSettings}
      className="space-y-6 rounded-2xl border border-purple-500/20 bg-[#151022] p-6 sm:p-8"
    >
      {initialLoadError && (
        <p role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-300">
          Website settings could not be loaded. Apply the portfolio settings migration before saving changes.
        </p>
      )}
      <div>
        <label htmlFor="site-title" className="mb-2 block text-sm text-gray-300">
          Website Title
        </label>

        <input
          id="site-title"
          required
          maxLength={80}
          value={settings.site_title}
          onChange={(event) =>
            setSettings({ ...settings, site_title: event.target.value })
          }
          className="w-full rounded-lg border border-purple-500/20 bg-[#090713] p-3 text-white outline-none focus:border-purple-400"
        />
      </div>

      <div>
        <label htmlFor="site-tagline" className="mb-2 block text-sm text-gray-300">
          Website Tagline
        </label>

        <input
          id="site-tagline"
          required
          maxLength={180}
          value={settings.tagline}
          onChange={(event) =>
            setSettings({ ...settings, tagline: event.target.value })
          }
          className="w-full rounded-lg border border-purple-500/20 bg-[#090713] p-3 text-white outline-none focus:border-purple-400"
        />
      </div>

      <div>
        <label htmlFor="site-accent-color" className="mb-2 block text-sm text-gray-300">
          Accent Colour
        </label>

        <div className="flex items-center gap-4">
          <input
            id="site-accent-color"
            type="color"
            value={settings.accent_color}
            onChange={(event) =>
              setSettings({
                ...settings,
                accent_color: event.target.value,
              })
            }
            className="h-12 w-16 cursor-pointer rounded"
          />

          <span className="text-sm text-gray-400">
            {settings.accent_color}
          </span>
        </div>
      </div>

      <label htmlFor="site-show-email" className="flex items-center gap-3 text-sm text-gray-300">
        <input
          id="site-show-email"
          type="checkbox"
          checked={settings.show_email}
          onChange={(event) =>
            setSettings({
              ...settings,
              show_email: event.target.checked,
            })
          }
          className="h-4 w-4 accent-purple-600"
        />
        Show email address on portfolio
      </label>

      {message && (
        <p role="status" className="rounded-lg bg-purple-500/10 p-3 text-sm text-purple-300">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-purple-600 px-6 py-3 font-semibold hover:bg-purple-500 disabled:opacity-50"
      >
        {loading ? "Saving..." : "Save Settings"}
      </button>
    </form>
  );
}
