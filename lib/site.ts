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

export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" || (process.env.NEXT_PUBLIC_APP_ENV || "production") !== "production" ? "" : clean(process.env.NEXT_PUBLIC_ROOT_DOMAIN).replace(/^www\./, "");
/**
 * Which copy of the app this is. The dev Vercel project (wishwell-dev.vercel.app) sets
 * NEXT_APP_ENV=dev along with its own Supabase project and NEXT_SITE_DOMAIN (next.config.ts maps
 * them to these NEXT_PUBLIC_ names), so dev has
 * its own database, logins and address. Vercel preview builds (a pull request) use their own address,
 * so nothing on a preview or on dev ever links to production.
 */
const VERCEL_PREVIEW = process.env.NEXT_PUBLIC_VERCEL_ENV === "preview";
export const APP_ENV = (process.env.NEXT_PUBLIC_APP_ENV ?? "").trim().toLowerCase() || "production";
/** Dev or a preview: shows the "Dev" tag and keeps search engines out. */
export const IS_PREVIEW = VERCEL_PREVIEW || APP_ENV !== "production";
const PREVIEW = VERCEL_PREVIEW;
export const SITE_DOMAIN = PREVIEW
  ? clean(process.env.NEXT_PUBLIC_VERCEL_BRANCH_URL || process.env.NEXT_PUBLIC_VERCEL_URL)
  : clean(process.env.NEXT_PUBLIC_SITE_DOMAIN) || ROOT_DOMAIN;
export const SITE_URL = SITE_DOMAIN ? `https://${SITE_DOMAIN}` : "";
export const OLD_HOSTS = IS_PREVIEW ? [] : (process.env.NEXT_PUBLIC_OLD_HOSTS ?? "").split(",").map(clean).filter((h) => h && h !== SITE_DOMAIN);

/** Where links back to the app should point: the main address if set, else the current address. */
export function siteOrigin(): string {
  if (SITE_URL) return SITE_URL;
  return typeof window !== "undefined" ? window.location.origin : "";
}
