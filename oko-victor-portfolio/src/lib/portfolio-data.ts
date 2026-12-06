import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type PublicProfile = {
  full_name: string | null;
  title: string | null;
  bio: string | null;
  location: string | null;
  email: string | null;
  github_url: string | null;
  linkedin_url: string | null;
};

export type SiteSettings = {
  site_title: string;
  tagline: string;
  accent_color: string;
  show_email: boolean;
};

export type PublicProject = {
  id: string;
  title: string;
  description: string | null;
  tech_stack: string[] | null;
  github_url: string | null;
  live_url: string | null;
};

const ARITHMETICA_PROJECT: PublicProject = {
  id: "arithmetica",
  title: "Arithmetica",
  description:
    "Arithmetica is a web-based calculator powered by independent Python and Go calculation engines. It features a responsive interface and communicates with cloud-hosted backend APIs.",
  tech_stack: [
    "Python",
    "Go",
    "JavaScript",
    "HTML",
    "CSS",
    "REST API",
    "Render",
    "Vercel",
  ],
  github_url: "https://github.com/oko-victor/learn-",
  live_url: "https://arithmetica-calculator.vercel.app",
};

function includeArithmetica(projects: PublicProject[]) {
  return [
    ...projects.filter(
      (project) => project.title.trim().toLowerCase() !== "arithmetica",
    ),
    ARITHMETICA_PROJECT,
  ];
}

export const DEFAULT_PROFILE: PublicProfile = {
  full_name: "Oko Victor",
  title: "Aspiring Backend Developer",
  bio: null,
  location: "Nasarawa, Nigeria",
  email: "v9033876@gmail.com",
  github_url: "https://github.com/oko-victor",
  linkedin_url: "https://www.linkedin.com/in/victor-oko-757a21428/",
};

export const DEFAULT_SETTINGS: SiteSettings = {
  site_title: "Oko Victor Portfolio",
  tagline: "Aspiring backend developer learning Python and Go.",
  accent_color: "#8b5cf6",
  show_email: true,
};

const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("site_settings")
      .select("site_title, tagline, accent_color, show_email")
      .eq("id", 1)
      .maybeSingle();

    return {
      ...DEFAULT_SETTINGS,
      ...(data ?? {}),
      accent_color:
        data?.accent_color && /^#[\da-f]{6}$/i.test(data.accent_color)
          ? data.accent_color
          : DEFAULT_SETTINGS.accent_color,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export const getPublicPortfolioData = cache(async () => {
  try {
    const supabase = await createClient();
    const [profileResult, projectsResult, settings] = await Promise.all([
      supabase
        .from("public_profile")
        .select("full_name, title, bio, location, email, github_url, linkedin_url")
        .limit(1)
        .maybeSingle(),
      supabase
        .from("projects")
        .select("id, title, description, tech_stack, github_url, live_url")
        .eq("status", "published")
        .order("created_at", { ascending: false }),
      getSiteSettings(),
    ]);

    return {
      profile: { ...DEFAULT_PROFILE, ...(profileResult.data ?? {}) } as PublicProfile,
      projects: includeArithmetica(
        (projectsResult.data ?? []) as PublicProject[],
      ),
      settings,
      profileUnavailable: Boolean(profileResult.error),
      projectsUnavailable: Boolean(projectsResult.error),
    };
  } catch {
    return {
      profile: DEFAULT_PROFILE,
      projects: [ARITHMETICA_PROJECT],
      settings: DEFAULT_SETTINGS,
      profileUnavailable: true,
      projectsUnavailable: true,
    };
  }
});

export const getPublicSiteSettings = getSiteSettings;

export function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}
