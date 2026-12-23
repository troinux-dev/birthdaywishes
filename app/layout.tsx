import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/caveat";
import "@fontsource-variable/nunito";
import "@fontsource/luckiest-guy";
import "./globals.css";
import "./app.css";
import { AuthProvider } from "@/components/AuthProvider";
import Confetti from "@/components/Confetti";
import { BRAND } from "@/lib/brand";
import { IS_PREVIEW, SITE_URL } from "@/lib/site";

/** Share links use whatever address the app is served from (Vercel today, Hostinger next). */
export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const proto = (h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")).split(",")[0].trim();
  return {
  metadataBase: new URL(SITE_URL || `${proto}://${host}`),
  title: { default: `${BRAND.name} · ${BRAND.tagline}`, template: `%s · ${BRAND.name}` },
  description: BRAND.description,
  applicationName: BRAND.name,
  openGraph: { siteName: BRAND.name, title: BRAND.name, description: BRAND.description, type: "website" },
  twitter: { card: "summary_large_image", title: BRAND.name, description: BRAND.description },
  // Dev and preview builds stay out of search results.
  ...(IS_PREVIEW ? { robots: { index: false, follow: false } } : {}),
  };
}

export const viewport: Viewport = {
  themeColor: "#140f2b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <Confetti />
          {IS_PREVIEW && <span className="dev-badge" title="Dev build: its own test database and logins, separate from production.">Dev</span>}
        </AuthProvider>
      </body>
    </html>
  );
}
