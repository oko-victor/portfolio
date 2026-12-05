import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import "./globals.css";
import { getPublicSiteSettings } from "@/lib/portfolio-data";

async function RequestTimeMarker() {
  await connection();
  return null;
}

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings();
  const title = settings.site_title || "Oko Victor Portfolio";
  const description =
    settings.tagline || "Aspiring backend developer learning Python and Go.";
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const deploymentHost = process.env.VERCEL_URL?.trim();
  const metadataBase = new URL(
    configuredSiteUrl ||
      (deploymentHost ? `https://${deploymentHost}` : "http://localhost:3000")
  );

  return {
    metadataBase,
    title,
    description,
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
