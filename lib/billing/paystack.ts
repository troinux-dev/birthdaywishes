import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack adapter (server only). Another provider (e.g. Paddle) gets its own file with the same shape.
 * Keys come from server settings only, never NEXT_PUBLIC_:
 *   PAYSTACK_SECRET_KEY       sk_test_… on dev, sk_live_… on production
 *   PAYSTACK_WEBHOOK_SECRET   optional whsec_… for Paystack's newer signed header (Paystack-Signature)
 */
// Local tests only: a fake Paystack on this machine. Anything else always uses Paystack itself.
const LOCAL = (process.env.PAYSTACK_API_BASE ?? "").trim();
const API = /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(LOCAL) && process.env.VERCEL !== "1" ? LOCAL : "https://api.paystack.co";
const key = () => (process.env.PAYSTACK_SECRET_KEY ?? "").trim();
export const paystackConfigured = () => /^sk_(test|live)_[A-Za-z0-9]+$/.test(key());
export const paystackLive = () => key().startsWith("sk_live_");

/** Paystack sends webhooks only from these addresses (test and live). */
export const PAYSTACK_IPS = ["52.31.139.75", "52.49.173.169", "52.214.14.220"];

type PsResponse<T> = { status: boolean; message: string; data: T };

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  if (!paystackConfigured()) throw new Error("Payments aren't set up yet (PAYSTACK_SECRET_KEY).");
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  let j: PsResponse<T> | null = null;
  try { j = (await res.json()) as PsResponse<T>; } catch { /* not JSON */ }
  if (!res.ok || !j?.status) throw new Error(`Paystack: ${j?.message ?? res.status}`);
  return j.data;
}

const enc = encodeURIComponent;

export type PsAuthorization = { authorization_code?: string; last4?: string; country_code?: string; channel?: string; reusable?: boolean };
export type PsTransaction = {
  id: number; status: string; reference: string; amount: number; currency: string; paid_at?: string; channel?: string;
  customer?: { email?: string; customer_code?: string };
  authorization?: PsAuthorization;
  plan?: string | { plan_code?: string } | null;
  metadata?: unknown;
};

export function initialize(p: { email: string; amountCents: number; reference: string; callbackUrl: string; plan?: string; channels?: string[]; metadata: Record<string, string> }) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("POST", "/transaction/initialize", {
    email: p.email, amount: String(p.amountCents), currency: "ZAR", reference: p.reference, callback_url: p.callbackUrl,
    ...(p.plan ? { plan: p.plan } : {}), ...(p.channels ? { channels: p.channels } : {}), metadata: JSON.stringify(p.metadata),
  });
}

export const verify = (reference: string) => call<PsTransaction>("GET", `/transaction/verify/${enc(reference)}`);

export const createPlan = (name: string, amountCents: number) =>
  call<{ plan_code: string }>("POST", "/plan", { name, interval: "annually", amount: amountCents, currency: "ZAR" });

export const createSubscription = (p: { customer: string; plan: string; authorization: string; startDate: string }) =>
  call<{ subscription_code: string; email_token: string; next_payment_date: string }>("POST", "/subscription", {
    customer: p.customer, plan: p.plan, authorization: p.authorization, start_date: p.startDate,
  });

export const fetchSubscription = (code: string) =>
  call<{ subscription_code: string; email_token: string; status: string; next_payment_date: string | null }>("GET", `/subscription/${enc(code)}`);

export const manageLink = (code: string) => call<{ link: string }>("GET", `/subscription/${enc(code)}/manage/link/`);

export const disableSubscription = (code: string, token: string) => call<unknown>("POST", "/subscription/disable", { code, token });

export const refund = (reference: string) => call<{ status?: string }>("POST", "/refund", { transaction: reference });

const hexEq = (a: string, b: string) => {
  if (!/^[0-9a-f]+$/i.test(a) || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a.toLowerCase(), "hex"), Buffer.from(b.toLowerCase(), "hex"));
};

/**
 * Is this webhook really from Paystack? Checks the newer Paystack-Signature header (timestamp, within
 * 5 minutes, HMAC SHA-512 with the webhook signing secret) when that secret is set, otherwise the
 * legacy x-paystack-signature header (HMAC SHA-512 of the raw body with the secret key).
 */
export function verifySignature(raw: string, headers: Headers, nowSec = Math.floor(Date.now() / 1000)): boolean {
  const whsec = (process.env.PAYSTACK_WEBHOOK_SECRET ?? "").trim();
  const signed = headers.get("paystack-signature");
  if (whsec && signed) {
    let t = ""; const sigs: string[] = [];
    for (const part of signed.split(",")) {
      const [k, ...rest] = part.trim().split("="); const v = rest.join("=");
      if (k === "t") t = v; else if (k === "v1") sigs.push(v.includes(":") ? v.slice(v.indexOf(":") + 1) : v);
    }
    if (!/^\d{9,11}$/.test(t) || Math.abs(nowSec - Number(t)) > 300) return false;
    const want = createHmac("sha512", whsec).update(`${t}.${raw}`).digest("hex");
    return sigs.some((s) => hexEq(s, want));
  }
  const legacy = headers.get("x-paystack-signature") ?? "";
  if (!legacy || !key()) return false;
  return hexEq(legacy, createHmac("sha512", key()).update(raw).digest("hex"));
}
