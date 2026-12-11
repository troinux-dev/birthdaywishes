import type { NextConfig } from "next";
import pkg from "./package.json";

// Hostinger builds Next.js apps with `output: "standalone"` (it wraps this config automatically),
// so keep this a plain object export, not a function.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Shown in the Customize panel so admins can see which release is live (see CHANGELOG.md).
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },
  // The share-image route reads these at runtime; make sure standalone builds include them.
  outputFileTracingIncludes: {
    "/b/[slug]/opengraph-image": ["./assets/og-fonts/**"],
  },
};

export default nextConfig;
