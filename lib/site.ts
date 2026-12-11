/**
 * The app's main address, set in one place so moving hosts (Vercel → Hostinger) or adding
 * your own domain is a settings change, not a code change.
 *
 *   NEXT_PUBLIC_ROOT_DOMAIN  your main domain, e.g. "wishwell.co.za" (no https, no www).
 *                            Empty = use whatever address the app is opened on.
 *   NEXT_PUBLIC_OLD_HOSTS    comma-separated addresses to forward to the main domain once it's set,
 *                            e.g. "birthdaywishes-tan.vercel.app". Visitors (and Google's sign-in
 *                            screen) then always see the main domain.
 */
export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
export const SITE_URL = ROOT_DOMAIN ? `https://${ROOT_DOMAIN}` : "";
export const OLD_HOSTS = (process.env.NEXT_PUBLIC_OLD_HOSTS ?? "")
  .split(",").map((h) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter(Boolean);

/** Where links back to the app should point: the main domain if set, else the current address. */
export function siteOrigin(): string {
  if (SITE_URL) return SITE_URL;
  return typeof window !== "undefined" ? window.location.origin : "";
}
