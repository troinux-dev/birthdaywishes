/**
 * Plans and prices (v0.20.5, #130; decisions in #124). Shared by the app and the server, no secrets.
 *
 *   Free      3 new pages · videos up to 60 s · memories kept 30 days after the celebration
 *   Pro       10 pages · memories forever · premium themes
 *   Pro Plus  unlimited pages · videos up to 2 minutes · everything in Pro
 *
 * Prices live in the database (billing_prices), one per region and plan, set by admins. The region comes
 * from the time zone of the visitor's device. Paystack (South Africa) charges in rand, so a global
 * price is charged at its rand amount using the admin's exchange rates.
 */
export type Tier = "free" | "pro" | "pro_plus";
export type PaidTier = Exclude<Tier, "free">;
export type Region = "za" | "us" | "uk" | "eu" | "row";
export type Currency = "ZAR" | "USD" | "GBP" | "EUR";
export type Mode = "renew" | "once";

export const REGIONS: { id: Region; label: string; currency: Currency }[] = [
  { id: "za", label: "South Africa", currency: "ZAR" },
  { id: "us", label: "United States", currency: "USD" },
  { id: "uk", label: "United Kingdom", currency: "GBP" },
  { id: "eu", label: "Europe", currency: "EUR" },
  { id: "row", label: "Rest of world", currency: "USD" },
];
export const TIER_NAME: Record<Tier, string> = { free: "Free", pro: "Pro", pro_plus: "Pro Plus" };
export const PAGE_LIMIT: Record<Tier, number | null> = { free: 3, pro: 10, pro_plus: null };
export const VIDEO_SECONDS: Record<Tier, number> = { free: 60, pro: 60, pro_plus: 120 };
export const REFUND_DAYS = 7;

/** Same rule as the database's billing_region(): which prices a device's time zone sees. */
export function regionFromTimeZone(tz: string | null | undefined): Region {
  if (!tz || tz.length > 64) return "za";
  if (["Africa/Johannesburg", "Africa/Maseru", "Africa/Mbabane"].includes(tz)) return "za";
  if (tz.startsWith("America/") || tz.startsWith("US/") || tz === "Pacific/Honolulu") return "us";
  if (["Europe/London", "Europe/Belfast", "Europe/Guernsey", "Europe/Isle_of_Man", "Europe/Jersey", "GB", "GB-Eire"].includes(tz)) return "uk";
  if (tz.startsWith("Europe/") || ["Atlantic/Canary", "Atlantic/Madeira", "Atlantic/Azores"].includes(tz)) return "eu";
  return "row";
}

export function deviceTimeZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; }
}

export type PriceRow = { region: Region; tier: PaidTier; currency: Currency; amount: number };
export type BillingSettings = { upgrade_discount_pct: number; zar_per_usd: number; zar_per_gbp: number; zar_per_eur: number };

const SYMBOL: Record<Currency, string> = { ZAR: "R", USD: "US$", GBP: "£", EUR: "€" };
/** "R47", "US$4.99", "£3.99". Whole rand amounts show without cents. */
export function money(amount: number, currency: Currency): string {
  const whole = Math.abs(amount - Math.round(amount)) < 0.005;
  return `${SYMBOL[currency]}${whole && currency === "ZAR" ? Math.round(amount) : amount.toFixed(2)}`;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function rateToZar(currency: Currency, s: BillingSettings): number {
  return currency === "ZAR" ? 1 : currency === "USD" ? Number(s.zar_per_usd) : currency === "GBP" ? Number(s.zar_per_gbp) : Number(s.zar_per_eur);
}

/** Rand cents actually charged for an amount in a currency. */
export function zarCents(amount: number, currency: Currency, s: BillingSettings): number {
  return Math.round(round2(amount) * rateToZar(currency, s) * 100);
}

export type Quote = { region: Region; tier: PaidTier; kind: "new" | "upgrade"; currency: Currency; amount: number; amountCents: number };

/**
 * What a checkout costs. A new plan costs the region's price. An upgrade from Pro to Pro Plus costs the
 * price gap less the admin's discount (50% by default), for the rest of the current year.
 * Returns null if the region's prices are missing or don't make sense.
 */
export function quote(prices: PriceRow[], s: BillingSettings, region: Region, tier: PaidTier, kind: "new" | "upgrade"): Quote | null {
  const p = (t: PaidTier) => prices.find((r) => r.region === region && r.tier === t);
  const target = p(tier);
  if (!target || !(Number(target.amount) > 0)) return null;
  const currency = target.currency;
  let amount = Number(target.amount);
  if (kind === "upgrade") {
    const pro = p("pro");
    if (tier !== "pro_plus" || !pro || pro.currency !== currency) return null;
    const gap = Number(target.amount) - Number(pro.amount);
    if (!(gap > 0)) return null;
    const pct = Math.min(100, Math.max(0, Math.round(Number(s.upgrade_discount_pct))));
    amount = round2((gap * (100 - pct)) / 100);
  }
  return { region, tier, kind, currency, amount, amountCents: zarCents(amount, currency, s) };
}
