export function siteUrl(): string {
  // Read at runtime on the server (not inlined at build time).
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
export function questionnaireUrl(token: string): string {
  return `${siteUrl()}/q/${token}`;
}
