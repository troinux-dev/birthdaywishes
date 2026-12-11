import type { Metadata } from "next";
import { headers } from "next/headers";
import BirthdayShell from "@/components/BirthdayShell";
import { fetchBirthday, shareDescription, shareTitle } from "@/lib/server";

type Props = { params: Promise<{ slug: string }>; children: React.ReactNode };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { slug } = await params;
  const b = await fetchBirthday(slug);
  const title = shareTitle(b);
  const description = shareDescription(b);
  // Absolute base for the share image, from the host the visitor used (works for subdomains too).
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const proto = (h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")).split(",")[0].trim();
  return {
    metadataBase: new URL(`${proto}://${host}`),
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false, follow: false }, // personal pages: keep out of search engines
  };
}

export default async function BirthdayLayout({ params, children }: Props) {
  const { slug } = await params;
  let clean = slug.toLowerCase();
  try { clean = decodeURIComponent(slug).toLowerCase(); } catch { /* broken link: shows the not-found page */ }
  return <BirthdayShell slug={clean}>{children}</BirthdayShell>;
}
