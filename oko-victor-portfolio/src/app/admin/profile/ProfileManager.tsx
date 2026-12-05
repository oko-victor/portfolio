"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string;
  title: string;
  bio: string;
  location: string;
  email: string;
  github_url: string;
  linkedin_url: string;
};

const defaults: Profile = {
  full_name: "Oko Victor",
  title: "Aspiring Backend Developer",
  bio: "",
  location: "Nasarawa, Nigeria",
  email: "v9033876@gmail.com",
  github_url: "https://github.com/oko-victor",
  linkedin_url: "https://www.linkedin.com/in/victor-oko-757a21428/",
};

export default function ProfileManager({
  userId,
  initialProfile,
  initialLoadError,
}: {
  userId: string;
  initialProfile: Partial<Profile> | null;
  initialLoadError: boolean;
}) {
  const [profile, setProfile] = useState<Profile>({
    ...defaults,
    ...(initialProfile ?? {}),
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  function updateField(field: keyof Profile, value: string) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const normalized = Object.fromEntries(
      Object.entries(profile).map(([key, value]) => [key, value.trim()])
    ) as Profile;
    const isWebUrl = (value: string) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
      } catch {
        return false;
      }
    };

    if (!normalized.full_name || !normalized.title) {
      setMessage("Please enter your name and professional title.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) {
      setMessage("Enter a valid email address.");
      return;
    }
    if (!isWebUrl(normalized.github_url) || !isWebUrl(normalized.linkedin_url)) {
      setMessage("Social profile links must be valid http or https URLs.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.from("profiles").upsert(
        {
          id: userId,
          ...normalized,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      ).select("id").maybeSingle();

      if (error || !data) {
        setMessage("Could not save profile. Check the profile table and its RLS policies.");
        return;
      }

      setProfile(normalized);
      setMessage("Your profile has been saved successfully.");
    } catch {
      setMessage("Could not save profile. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const fields: {
    key: keyof Profile;
    label: string;
    multiline?: boolean;
    required?: boolean;
    maxLength: number;
  }[] = [
    { key: "full_name", label: "Full Name", required: true, maxLength: 100 },
    { key: "title", label: "Professional Title", required: true, maxLength: 120 },
    { key: "bio", label: "Biography", multiline: true, maxLength: 1600 },
    { key: "location", label: "Location", maxLength: 100 },
    { key: "email", label: "Email Address", required: true, maxLength: 254 },
    { key: "github_url", label: "GitHub URL", maxLength: 300 },
    { key: "linkedin_url", label: "LinkedIn URL", maxLength: 300 },
  ];

  return (
    <form
      onSubmit={saveProfile}
      className="space-y-5 rounded-2xl border border-purple-500/20 bg-[#151022] p-6 sm:p-8"
    >
      {initialLoadError && (
        <p role="alert" className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-300">
          The saved profile could not be loaded. Check that the profiles table exists and allows the admin to read it.
        </p>
      )}
      {fields.map((field) => (
        <div key={field.key}>
          <label htmlFor={`profile-${field.key}`} className="mb-2 block text-sm font-medium text-gray-300">
            {field.label}
          </label>

          {field.multiline ? (
            <textarea
              id={`profile-${field.key}`}
              maxLength={field.maxLength}
              value={profile[field.key]}
              onChange={(event) =>
                updateField(field.key, event.target.value)
              }
              rows={6}
              className="w-full rounded-lg border border-purple-500/20 bg-[#090713] p-3 text-white outline-none focus:border-purple-400"
            />
          ) : (
            <input
              id={`profile-${field.key}`}
              type={field.key === "email" ? "email" : field.key.endsWith("_url") ? "url" : "text"}
              required={field.required}
              maxLength={field.maxLength}
              value={profile[field.key]}
              onChange={(event) =>
                updateField(field.key, event.target.value)
              }
              className="w-full rounded-lg border border-purple-500/20 bg-[#090713] p-3 text-white outline-none focus:border-purple-400"
            />
          )}
        </div>
      ))}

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
        {loading ? "Saving..." : "Save Profile"}
      </button>
    </form>
  );
}
