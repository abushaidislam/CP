import type { NextConfig } from "next";
import { PREVIEW_ROUTE_CSP } from "./lib/sandbox/sandbox-security";
import packageJson from "./package.json";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
    NEXT_PUBLIC_SUPABASE_URL:
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      "https://mnjgohqodkrufvmicwhs.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      "sb_publishable_4vbdqr0F03ZHEql2cPpMkg_Xe0ISx-L",
  },
  output: "standalone",
  transpilePackages: ["typescript"],
  experimental: {
    agentUpgrade: "security",
  },
  allowedDevOrigins: [
    "*.run.app",
    "ais-dev-wvssokgshakuhhubiepyef-410246434679.asia-southeast1.run.app",
    "ais-pre-wvssokgshakuhhubiepyef-410246434679.asia-southeast1.run.app",
    "ais-dev-tz3utjid7yj3cvw3fuytqc-410246434679.asia-southeast1.run.app",
    "ais-pre-tz3utjid7yj3cvw3fuytqc-410246434679.asia-southeast1.run.app",
    "localhost",
    "localhost:3000",
    "127.0.0.1",
    "127.0.0.1:3000",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
        ],
      },
      {
        source: "/preview/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: PREVIEW_ROUTE_CSP,
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/api/((?!repo-sync/preview/).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
