export function getSiteUrl() {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const deploymentHost = process.env.VERCEL_URL?.trim();
  const value =
    configuredSiteUrl ||
    (deploymentHost ? `https://${deploymentHost}` : "http://localhost:3000");
  const url = new URL(value);

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use http or https.");
  }

  return url;
}
