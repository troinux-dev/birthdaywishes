import "server-only";
import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase";
import * as ps from "./paystack";
import { quote, regionFromTimeZone, TIER_NAME, REFUND_DAYS, zarCents, type BillingSettings, type Mode, type PaidTier, type PriceRow } from "./plans";

/**
 * Billing core (#130). Provider-neutral: decides prices, records checkouts, switches plans on and off.
 * Only this server code writes billing_checkouts, subscriptions, billing_events and plan tiers,
 * with the service role. A plan switches on only after a verified payment, never because the browser says so.
 */
const env = (...n: string[]) => n.map((k) => process.env[k]?.trim()).find(Boolean) ?? "";

export function admin(): SupabaseClient | null {
  const k = env("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");
  if (!SUPABASE_URL || !k) return null;
  return createClient(SUPABASE_URL, k, { auth: { persistSession: false, autoRefreshToken: false } });
}

export class BillingError extends Error { constructor(msg: string, public status = 400) { super(msg); } }

/** The signed-in user from "Authorization: Bearer <access token>", checked with Supabase. */
export async function userFrom(req: Request, sb: SupabaseClient): Promise<User> {
  const h = req.headers.get("authorization") ?? "";
  const token = /^Bearer ([A-Za-z0-9._-]{1,4096})$/.exec(h)?.[1];
  if (!token) throw new BillingError("Please sign in.", 401);
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) throw new BillingError("Please sign in.", 401);
  return data.user;
}

const addYear = (d: Date) => { const n = new Date(d); n.setUTCFullYear(n.getUTCFullYear() + 1); return n; };

async function pricing(sb: SupabaseClient): Promise<{ prices: PriceRow[]; settings: BillingSettings }> {
  const [p, s] = await Promise.all([sb.from("billing_prices").select("region,tier,currency,amount"), sb.from("billing_settings").select("*").maybeSingle()]);
  if (p.error || s.error || !s.data) throw new BillingError("Prices aren't available right now.", 503);
  return { prices: (p.data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })) as PriceRow[], settings: s.data as BillingSettings };
}

type Sub = { user_id: string; tier: PaidTier; mode: Mode; status: string; period_start: string; period_end: string; customer_code: string | null; subscription_code: string | null; email_token: string | null; card_last4: string | null; last_reference: string | null };
const ACTIVE = ["active", "non_renewing", "past_due", "cancelled"];
const isLive = (s: Sub | null) => !!s && ACTIVE.includes(s.status) && Date.parse(s.period_end) > Date.now();

async function subOf(sb: SupabaseClient, userId: string): Promise<Sub | null> {
  const { data } = await sb.from("subscriptions").select("*").eq("user_id", userId).maybeSingle();
  return (data as Sub | null) ?? null;
}

/** A Paystack plan (yearly, rand) for this tier and amount, made the first time it's needed. */
async function planCode(sb: SupabaseClient, tier: PaidTier, cents: number): Promise<string> {
  const { data } = await sb.from("billing_provider_plans").select("plan_code").eq("provider", "paystack").eq("tier", tier).eq("amount_cents", cents).maybeSingle();
  if (data?.plan_code) return data.plan_code;
  const made = await ps.createPlan(`Wish Well ${TIER_NAME[tier]} (R${(cents / 100).toFixed(2)} a year)`, cents);
  await sb.from("billing_provider_plans").upsert({ provider: "paystack", tier, amount_cents: cents, plan_code: made.plan_code });
  return made.plan_code;
}

const newReference = (kind: string) => `ww_${kind}_${Date.now().toString(36)}_${randomBytes(6).toString("hex")}`;

/** Start a checkout. Returns Paystack's page to send the person to. */
export async function startCheckout(sb: SupabaseClient, user: User, body: unknown, origin: string) {
  const b = (body ?? {}) as Record<string, unknown>;
  const tier = b.tier === "pro" || b.tier === "pro_plus" ? b.tier : null;
  const mode: Mode | null = b.mode === "renew" || b.mode === "once" ? b.mode : null;
  const kind = b.kind === "upgrade" ? "upgrade" : "new";
  const tz = typeof b.tz === "string" ? b.tz.slice(0, 64) : "";
  if (!tier || !mode) throw new BillingError("Choose a plan and how to pay.");
  if (!user.email) throw new BillingError("Your account needs an email address to pay.");
  const current = await subOf(sb, user.id);
  if (kind === "upgrade") {
    if (!isLive(current) || current!.tier !== "pro" || tier !== "pro_plus") throw new BillingError("Upgrading is for active Pro plans.");
  } else if (isLive(current) && (current!.tier === tier || current!.tier === "pro_plus")) {
    throw new BillingError(`You're already on ${TIER_NAME[current!.tier]}.`);
  } else if (isLive(current) && current!.tier === "pro" && tier === "pro_plus") {
    throw new BillingError("You're on Pro: use the upgrade price instead.");
  }
  const region = regionFromTimeZone(tz);
  const { prices, settings } = await pricing(sb);
  const q = quote(prices, settings, region, tier, kind);
  if (!q) throw new BillingError("That price isn't available.", 503);
  const upgradeMode: Mode = kind === "upgrade" ? current!.mode : mode;
  const reference = newReference(kind === "upgrade" ? "up" : "new");
  if (kind === "upgrade" && q.amountCents < 100) {
    // A 100% discount: nothing to pay.
    await sb.from("billing_checkouts").insert({ reference, user_id: user.id, kind, tier, mode: upgradeMode, region, shown_currency: q.currency, shown_amount: q.amount, amount_cents: 1, status: "pending" });
    await activate(sb, reference, { amount: 1, currency: "ZAR", status: "success", reference, id: 0 } as ps.PsTransaction, true);
    return { url: `${origin}/account/return?reference=${reference}` };
  }
  const { error } = await sb.from("billing_checkouts").insert({
    reference, user_id: user.id, kind, tier, mode: upgradeMode, region, shown_currency: q.currency, shown_amount: q.amount, amount_cents: q.amountCents,
  });
  if (error) throw new BillingError("Couldn't start the payment.", 500);
  const plan = kind === "new" && mode === "renew" ? await planCode(sb, tier, q.amountCents) : undefined;
  const init = await ps.initialize({
    email: user.email, amountCents: q.amountCents, reference, callbackUrl: `${origin}/account/return`, plan,
    channels: mode === "renew" || (kind === "upgrade" && upgradeMode === "renew") ? ["card"] : undefined,
    metadata: { reference, kind, tier, region },
  });
  return { url: init.authorization_url, reference };
}

async function setTier(sb: SupabaseClient, userId: string, tier: "free" | PaidTier) {
  await sb.from("account_plans").upsert({
    user_id: userId, plan: tier === "free" ? "free" : "paid", tier, updated_at: new Date().toISOString(),
    ...(tier === "free" ? {} : { paid_since: new Date().toISOString() }),
  }, { onConflict: "user_id" });
}

/**
 * A verified, successful payment for one of our checkouts: switch the plan on. Safe to run twice
 * (webhook and return page): only the first run changes anything.
 */
export async function activate(sb: SupabaseClient, reference: string, tx: ps.PsTransaction, preverified = false): Promise<"activated" | "already" | "mismatch" | "unknown"> {
  const { data: co } = await sb.from("billing_checkouts").select("*").eq("reference", reference).maybeSingle();
  if (!co) return "unknown";
  if (co.status === "paid") return "already";
  if (!preverified && (tx.status !== "success" || tx.currency !== "ZAR" || Number(tx.amount) !== Number(co.amount_cents))) {
    await sb.from("billing_checkouts").update({ status: "failed" }).eq("reference", reference).eq("status", "pending");
    return "mismatch";
  }
  const auth = tx.authorization ?? {};
  const claimed = await sb.from("billing_checkouts").update({
    status: "paid", paid_at: tx.paid_at ?? new Date().toISOString(), card_country: auth.country_code?.slice(0, 2) ?? null,
    card_last4: auth.last4?.slice(-4) ?? null, channel: (tx.channel ?? auth.channel ?? "").slice(0, 30) || null,
  }).eq("reference", reference).eq("status", "pending").select("reference");
  if (!claimed.data?.length) return "already";

  const now = new Date();
  const cur = await subOf(sb, co.user_id);
  const customer = tx.customer?.customer_code ?? cur?.customer_code ?? null;
  if (co.kind === "upgrade" && cur) {
    const row: Partial<Sub> & { updated_at: string } = { tier: "pro_plus", last_reference: reference, updated_at: now.toISOString() };
    // A card plan that renews: move the renewal to Pro Plus from the same date.
    if (cur.mode === "renew" && cur.subscription_code && cur.email_token && customer && auth.authorization_code && auth.reusable !== false) {
      try {
        const settings = (await sb.from("billing_settings").select("*").single()).data as BillingSettings;
        const za = (await sb.from("billing_prices").select("amount").eq("region", co.region).eq("tier", "pro_plus").single()).data;
        const cents = zarCents(Number(za?.amount ?? 0), co.shown_currency, settings);
        const code = await planCode(sb, "pro_plus", cents);
        await ps.disableSubscription(cur.subscription_code, cur.email_token);
        const made = await ps.createSubscription({ customer, plan: code, authorization: auth.authorization_code, startDate: cur.period_end });
        Object.assign(row, { subscription_code: made.subscription_code, email_token: made.email_token, status: "active" });
      } catch (e) {
        console.error("billing: moving the renewal to Pro Plus failed", (e as Error).message);
      }
    }
    await sb.from("subscriptions").update(row).eq("user_id", co.user_id);
  } else {
    const from = isLive(cur) ? new Date(Math.max(now.getTime(), Date.parse(cur!.period_end))) : now;
    await sb.from("subscriptions").upsert({
      user_id: co.user_id, provider: "paystack", tier: co.tier, mode: co.mode, status: "active",
      period_start: now.toISOString(), period_end: addYear(from).toISOString(), customer_code: customer,
      card_last4: auth.last4?.slice(-4) ?? cur?.card_last4 ?? null, last_reference: reference, updated_at: now.toISOString(),
      ...(co.mode === "renew" ? {} : { subscription_code: null, email_token: null }),
    }, { onConflict: "user_id" });
  }
  await setTier(sb, co.user_id, co.tier);
  await sb.from("owner_notices").insert({
    owner_id: co.user_id, tone: "good", title: `You're on ${TIER_NAME[co.tier as PaidTier]}`,
    body: co.kind === "upgrade" ? "Upgrade done. Unlimited pages and 2-minute videos are on." : "Thank you! Your memories are now kept forever.",
  });
  return "activated";
}

/** The return page asks: has this payment gone through? Checks with Paystack itself. */
export async function confirm(sb: SupabaseClient, user: User, reference: string) {
  if (!/^ww_[a-z0-9_]{8,60}$/.test(reference)) throw new BillingError("Unknown payment.", 404);
  const { data: co } = await sb.from("billing_checkouts").select("user_id,status,tier,kind").eq("reference", reference).maybeSingle();
  if (!co || co.user_id !== user.id) throw new BillingError("Unknown payment.", 404);
  if (co.status === "pending") {
    try { const tx = await ps.verify(reference); if (tx.status === "success") await activate(sb, reference, tx); else if (["failed", "abandoned", "reversed"].includes(tx.status)) await sb.from("billing_checkouts").update({ status: "failed" }).eq("reference", reference).eq("status", "pending"); }
    catch { /* still pending: the webhook will finish it */ }
  }
  const after = (await sb.from("billing_checkouts").select("status,tier,kind").eq("reference", reference).single()).data!;
  const sub = await subOf(sb, user.id);
  return { status: after.status as string, tier: after.tier as PaidTier, kind: after.kind as string, periodEnd: sub?.period_end ?? null };
}

const safeRef = (r: string) => r.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 48);

/** Paystack webhook events. Each one is stored once; repeats are ignored. */
export async function handleEvent(sb: SupabaseClient, raw: string, key: string): Promise<string> {
  const ev = JSON.parse(raw) as { event?: string; data?: Record<string, unknown> };
  const type = String(ev.event ?? "").slice(0, 60);
  const d = (ev.data ?? {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const reference = typeof d.reference === "string" ? d.reference.slice(0, 100) : null;
  const ins = await sb.from("billing_events").insert({ provider: "paystack", event_key: key, type, reference, payload: ev });
  if (ins.error) return ins.error.code === "23505" ? "duplicate" : "store-failed";
  const customer: string | null = d.customer?.customer_code ?? null;
  const findSub = async () => {
    if (d.subscription_code) { const r = await sb.from("subscriptions").select("*").eq("subscription_code", d.subscription_code).maybeSingle(); if (r.data) return r.data as Sub; }
    if (customer) { const r = await sb.from("subscriptions").select("*").eq("customer_code", customer).order("updated_at", { ascending: false }).limit(1).maybeSingle(); if (r.data) return r.data as Sub; }
    return null;
  };

  switch (type) {
    case "charge.success": {
      if (reference?.startsWith("ww_")) return activate(sb, reference, d as ps.PsTransaction);
      // A yearly renewal Paystack charged by itself.
      const plan = typeof d.plan === "object" && d.plan ? d.plan.plan_code : null;
      if (!plan) return "ignored";
      const sub = await findSub();
      if (!sub) return "no-subscription";
      const end = addYear(new Date(Math.max(Date.now(), Date.parse(sub.period_end))));
      const ref = `ww_renew_${safeRef(reference ?? String(d.id ?? Date.now()))}`;
      await sb.from("billing_checkouts").upsert({ reference: ref, user_id: sub.user_id, kind: "new", tier: sub.tier, mode: "renew", region: "za", shown_currency: "ZAR",
        shown_amount: Number(d.amount ?? 0) / 100, amount_cents: Math.max(1, Number(d.amount ?? 1)), status: "paid", paid_at: d.paid_at ?? new Date().toISOString(),
        card_last4: d.authorization?.last4?.slice?.(-4) ?? null, card_country: d.authorization?.country_code?.slice?.(0, 2) ?? null, channel: "card" }, { onConflict: "reference", ignoreDuplicates: true });
      await sb.from("subscriptions").update({ status: "active", period_start: new Date().toISOString(), period_end: end.toISOString(), last_reference: ref, updated_at: new Date().toISOString() }).eq("user_id", sub.user_id);
      await setTier(sb, sub.user_id, sub.tier);
      return "renewed";
    }
    case "subscription.create": {
      if (!customer || !d.subscription_code) return "ignored";
      const r = await sb.from("subscriptions").update({ subscription_code: String(d.subscription_code).slice(0, 60), email_token: String(d.email_token ?? "").slice(0, 60) || null,
        ...(d.next_payment_date ? { period_end: new Date(d.next_payment_date).toISOString() } : {}), updated_at: new Date().toISOString() })
        .eq("customer_code", customer).eq("mode", "renew").is("subscription_code", null).select("user_id");
      return r.data?.length ? "linked" : "no-subscription";
    }
    case "invoice.payment_failed": {
      const sub = await findSub(); if (!sub) return "no-subscription";
      await sb.from("subscriptions").update({ status: "past_due", updated_at: new Date().toISOString() }).eq("user_id", sub.user_id);
      await sb.from("owner_notices").insert({ owner_id: sub.user_id, tone: "warn", title: "Your renewal didn't go through",
        body: "Update your card in Account › Plan & billing within 7 days to keep your plan." });
      return "past-due";
    }
    case "subscription.not_renew":
    case "subscription.disable": {
      const sub = await findSub(); if (!sub || sub.subscription_code !== d.subscription_code) return "ignored";
      await sb.from("subscriptions").update({ status: type === "subscription.disable" ? "cancelled" : "non_renewing", updated_at: new Date().toISOString() }).eq("user_id", sub.user_id);
      return "cancelled";
    }
    default:
      return "ignored";
  }
}

/** Account › Plan & billing actions: change card, stop renewing, refund (first 7 days). */
export async function manage(sb: SupabaseClient, user: User, action: unknown) {
  const sub = await subOf(sb, user.id);
  if (!sub || !isLive(sub)) throw new BillingError("You don't have an active plan.");
  if (action === "card") {
    if (sub.mode !== "renew" || !sub.subscription_code) throw new BillingError("Your plan doesn't renew by card.");
    return { url: (await ps.manageLink(sub.subscription_code)).link };
  }
  if (action === "cancel") {
    if (sub.mode !== "renew" || !sub.subscription_code || !sub.email_token) throw new BillingError("Your plan doesn't renew, so there's nothing to cancel.");
    await ps.disableSubscription(sub.subscription_code, sub.email_token);
    await sb.from("subscriptions").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("user_id", user.id);
    return { ok: true, until: sub.period_end };
  }
  if (action === "refund") {
    const { data: last } = await sb.from("billing_checkouts").select("*").eq("user_id", user.id).eq("status", "paid")
      .not("reference", "like", "ww_renew_%").order("paid_at", { ascending: false }).limit(1).maybeSingle();
    if (!last || Date.now() - Date.parse(last.paid_at) > REFUND_DAYS * 86400_000) throw new BillingError(`Refunds are available for ${REFUND_DAYS} days after paying.`);
    if (last.amount_cents > 1) await ps.refund(last.reference);
    await sb.from("billing_checkouts").update({ status: "refunded", refunded_at: new Date().toISOString() }).eq("reference", last.reference);
    if (last.kind === "upgrade") {
      await sb.from("subscriptions").update({ tier: "pro", updated_at: new Date().toISOString() }).eq("user_id", user.id);
      await setTier(sb, user.id, "pro");
    } else {
      if (sub.subscription_code && sub.email_token) { try { await ps.disableSubscription(sub.subscription_code, sub.email_token); } catch { /* already off */ } }
      await sb.from("subscriptions").update({ status: "refunded", period_end: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("user_id", user.id);
      await setTier(sb, user.id, "free");
    }
    return { ok: true };
  }
  throw new BillingError("Unknown action.");
}

/** Daily: plans past their end (renewals past due get 7 days' grace) go back to Free. */
export async function expire(sb: SupabaseClient, now = new Date()) {
  const { data } = await sb.from("subscriptions").select("user_id,status,mode,period_end").in("status", ACTIVE);
  let n = 0;
  for (const s of data ?? []) {
    // Paid for one year (no automatic renewal): reminders 30 and 7 days before it ends.
    const daysLeft = Math.ceil((Date.parse(s.period_end) - now.getTime()) / 86400_000);
    if (s.mode === "once" && s.status === "active" && (daysLeft === 30 || daysLeft === 7)) {
      await sb.from("owner_notices").insert({ owner_id: s.user_id, tone: "info", title: `Your plan ends in ${daysLeft} days`,
        body: "Renew in Account › Plan & billing to keep your memories forever." });
    }
    const grace = s.status === "past_due" || s.status === "active" ? 7 * 86400_000 : 0;
    if (Date.parse(s.period_end) + grace > now.getTime()) continue;
    await sb.from("subscriptions").update({ status: "expired", updated_at: now.toISOString() }).eq("user_id", s.user_id);
    await setTier(sb, s.user_id, "free");
    await sb.from("owner_notices").insert({ owner_id: s.user_id, tone: "warn", title: "Your plan has ended", body: "You're back on Free. Renew any time in Account › Plan & billing." });
    n++;
  }
  return n;
}
