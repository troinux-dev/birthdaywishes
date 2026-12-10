import type { NextConfig } from "next";

// Hostinger builds Next.js apps with `output: "standalone"` (it wraps this config automatically),
// so keep this a plain object export, not a function.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The share-image route reads these at runtime; make sure standalone builds include them.
  outputFileTracingIncludes: {
    "/b/[slug]/opengraph-image": ["./assets/og-fonts/**"],
  },
};

export default nextConfig;
