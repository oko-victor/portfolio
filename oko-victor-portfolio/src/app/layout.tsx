import type { Metadata } from "next";
import { connection } from "next/server";
import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";
import "./globals.css";
import { getSiteUrl } from "@/lib/site-url";

async function RequestTimeMarker() {
  await connection();
  return null;
}

export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  cacheLife("minutes");
  cacheTag("portfolio-site-metadata");

  let title = "Oko Victor Portfolio";
  let description = "Aspiring backend developer learning Python and Go.";

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (supabaseUrl && publishableKey) {
      const endpoint = new URL("/rest/v1/site_settings", supabaseUrl);
      endpoint.searchParams.set("select", "site_title,tagline");
      endpoint.searchParams.set("id", "eq.1");
      endpoint.searchParams.set("limit", "1");

      const response = await fetch(endpoint, {
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${publishableKey}`,
        },
      });

      if (response.ok) {
        const rows = (await response.json()) as {
          site_title?: string | null;
          tagline?: string | null;
        }[];
        title = rows[0]?.site_title?.trim() || title;
        description = rows[0]?.tagline?.trim() || description;
      }
    }
  } catch {
    // Keep metadata available when optional settings cannot be read.
  }

  return {
    metadataBase: getSiteUrl().toString(),
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "en_NG",
      title,
      description,
      siteName: title,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <RequestTimeMarker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
