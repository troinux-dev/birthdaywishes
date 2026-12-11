/**
 * The app's addresses, set in one place so moving hosts or adding your own domain is a settings
 * change, not a code change. All three live in .env.production.
 *
 *   NEXT_PUBLIC_SITE_DOMAIN  the main address, e.g. "wishwellhq.co" (no https). Sign-in, verification,
 *                            Google and share links use it. Empty = whatever address the app is opened on.
 *   NEXT_PUBLIC_OLD_HOSTS    comma-separated addresses that forward to the main address (same path),
 *                            so visitors and Google's sign-in screen always see the main address.
 *   NEXT_PUBLIC_ROOT_DOMAIN  only for birthday subdomains (<slug>.<domain>); needs wildcard DNS.
 *                            Empty = birthday links are <main address>/b/<slug>.
 */
const clean = (v: string | undefined) =>
  (v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");

export const ROOT_DOMAIN = clean(process.env.NEXT_PUBLIC_ROOT_DOMAIN).replace(/^www\./, "");
export const SITE_DOMAIN = clean(process.env.NEXT_PUBLIC_SITE_DOMAIN) || ROOT_DOMAIN;
export const SITE_URL = SITE_DOMAIN ? `https://${SITE_DOMAIN}` : "";
export const OLD_HOSTS = (process.env.NEXT_PUBLIC_OLD_HOSTS ?? "").split(",").map(clean).filter((h) => h && h !== SITE_DOMAIN);

/** Where links back to the app should point: the main address if set, else the current address. */
export function siteOrigin(): string {
  if (SITE_URL) return SITE_URL;
  return typeof window !== "undefined" ? window.location.origin : "";
}
