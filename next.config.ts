import type { NextConfig } from "next";
import pkg from "./package.json";

/**
 * Public settings can come from either name: NEXT_PUBLIC_X (as in .env.production) or NEXT_X / X
 * (as set in the dev Vercel project). The short name wins when both are set, so a Vercel project can
 * override .env.production. These are all values the browser needs anyway (address, Supabase URL and
 * publishable key, Google client ID); real secrets never go here.
 */
const pick = (...names: string[]) => names.map((n) => process.env[n]?.trim()).find((v) => v) ?? "";
const PUBLIC = {
  NEXT_PUBLIC_APP_ENV: pick("NEXT_APP_ENV", "APP_ENV", "NEXT_PUBLIC_APP_ENV"),
  NEXT_PUBLIC_SITE_DOMAIN: pick("NEXT_SITE_DOMAIN", "SITE_DOMAIN", "NEXT_PUBLIC_SITE_DOMAIN"),
  NEXT_PUBLIC_SUPABASE_URL: pick("NEXT_SUPABASE_URL", "SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: pick("NEXT_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: pick("NEXT_GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_ID", "NEXT_PUBLIC_GOOGLE_CLIENT_ID"),
  // Browser-notification public key (the private key stays server-only as VAPID_PRIVATE_KEY).
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: pick("NEXT_VAPID_PUBLIC_KEY", "VAPID_PUBLIC_KEY", "NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
};

// Hostinger builds Next.js apps with `output: "standalone"` (it wraps this config automatically),
// so keep this a plain object export, not a function.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Shown in the Customize panel so admins can see which release is live (see CHANGELOG.md).
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version, ...PUBLIC },
  // The share-image route reads these at runtime; make sure standalone builds include them.
  outputFileTracingIncludes: {
    "/b/[slug]/opengraph-image": ["./assets/og-fonts/**"],
  },
  // Browser security headers on every response (#122). No full script policy yet: Google sign-in and
  // Supabase load from their own hosts; these block framing, MIME sniffing, plugins and base-tag tricks.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
      ],
    }];
  },
};

export default nextConfig;
