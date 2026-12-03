import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The portal lives inside a larger repository: keep Next.js scoped to this folder.
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  // Invoice and HR document uploads (PDF/images up to 20 MB) go through server actions.
  experimental: { serverActions: { bodySizeLimit: "21mb" } },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Questionnaire links carry a secret token: never index them.
      { source: "/q/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
