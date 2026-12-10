"use client";

import { useEffect, useState } from "react";

/** Your main domain, e.g. "birthdaywishes.co.za". Leave empty to use /b/<slug> links only. */
export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "").toLowerCase().replace(/^www\./, "");

/** The link you share for a birthday. */
export function shareUrl(slug: string): string {
  if (ROOT_DOMAIN) return `https://${slug}.${ROOT_DOMAIN}`;
  if (typeof window !== "undefined") return `${window.location.origin}/b/${slug}`;
  return `/b/${slug}`;
}

/**
 * Base path for links inside a birthday site: "" on its own subdomain
 * (19861210thandeka.domain.com/wishes), "/b/<slug>" everywhere else.
 */
export function useBasePath(slug: string): string {
  const [base, setBase] = useState(`/b/${slug}`);
  useEffect(() => {
    if (!window.location.pathname.startsWith("/b/")) setBase("");
  }, [slug]);
  return base;
}
