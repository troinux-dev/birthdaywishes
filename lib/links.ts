"use client";

import { useEffect, useState } from "react";

import { ROOT_DOMAIN, siteOrigin } from "./site";
export { ROOT_DOMAIN };

/** The link you share for a birthday. */
export function shareUrl(slug: string): string {
  if (ROOT_DOMAIN) return `https://${slug}.${ROOT_DOMAIN}`;
  if (typeof window !== "undefined") return `${siteOrigin()}/b/${slug}`;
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

/** A transfer link being accepted, remembered while signing up (the verification email opens a new tab) so Home can bring you back. */
export const TRANSFER_KEY = "ww:transfer";
