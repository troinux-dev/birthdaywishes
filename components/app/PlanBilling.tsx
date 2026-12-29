"use client";

import { useCallback, useEffect, useState } from "react";
import Sheet from "@/components/owner/Sheet";
import { supabase } from "@/lib/supabase";
import {
  deviceTimeZone, money, quote, regionFromTimeZone, REFUND_DAYS, TIER_NAME,
  type BillingSettings, type Mode, type PaidTier, type PriceRow, type Tier,
} from "@/lib/billing/plans";

/**
 * Account › Plan & billing (board 35, #130). Free: usage and the two yearly plans at the device's
 * regional price. Paid: renewal, card, upgrade, refund, history. Payment happens on Paystack's page.
 */
type MyPlan = { tier: Tier; page_limit: number | null; pages_used: number; legacy_pages: number; video_seconds: number };
type Sub = { tier: PaidTier; mode: Mode; status: string; period_end: string; card_last4: string | null };
type Paid = { reference: string; kind: string; tier: PaidTier; shown_currency: string; shown_amount: number; amount_cents: number; status: string; paid_at: string | null; created_at: string };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });

export async function billingCall(path: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const { data: s } = await supabase().auth.getSession();
  const res = await fetch(`/api/billing/${path}`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${s.session?.access_token ?? ""}` }, body: JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try { data = await res.json(); } catch { /* empty */ }
  return { ok: res.ok, data };
}

export default function PlanBilling({ userId }: { userId: string }) {
  const [plan, setPlan] = useState<MyPlan | null>(null);
  const [sub, setSub] = useState<Sub | null>(null);
  const [prices, setPrices] = useState<PriceRow[]>([]);
  const [settings, setSettings] = useState<BillingSettings | null>(null);
  const [history, setHistory] = useState<Paid[]>([]);
  const [pay, setPay] = useState<{ tier: PaidTier; kind: "new" | "upgrade" } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const region = regionFromTimeZone(deviceTimeZone());

  const load = useCallback(async () => {
    const sb = supabase();
    const [p, s, pr, st, h] = await Promise.all([
      sb.rpc("my_plan"),
      sb.from("subscriptions").select("tier,mode,status,period_end,card_last4").eq("user_id", userId).maybeSingle(),
      sb.from("billing_prices").select("region,tier,currency,amount"),
      sb.from("billing_settings").select("upgrade_discount_pct,zar_per_usd,zar_per_gbp,zar_per_eur").maybeSingle(),
      sb.from("billing_checkouts").select("reference,kind,tier,shown_currency,shown_amount,amount_cents,status,paid_at,created_at").eq("user_id", userId).in("status", ["paid", "refunded"]).order("created_at", { ascending: false }).limit(20),
    ]);
    if (p.data) setPlan(p.data as MyPlan);
    setSub((s.data as Sub | null) ?? null);
    setPrices(((pr.data ?? []) as PriceRow[]).map((r) => ({ ...r, amount: Number(r.amount) })));
    if (st.data) setSettings(st.data as BillingSettings);
    setHistory((h.data ?? []) as Paid[]);
  }, [userId]);
  useEffect(() => { load(); }, [load]);

  const tier: Tier = plan?.tier ?? "free";
  const live = !!sub && ["active", "non_renewing", "past_due", "cancelled"].includes(sub.status) && Date.parse(sub.period_end) > Date.now();
  const q = (t: PaidTier, kind: "new" | "upgrade" = "new") => (settings ? quote(prices, settings, region, t, kind) : null);
  const lastPaid = history.find((h) => h.status === "paid" && !h.reference.startsWith("ww_renew_"));
  const canRefund = !!lastPaid?.paid_at && Date.now() - Date.parse(lastPaid.paid_at) < REFUND_DAYS * 86400_000;

  const act = async (action: "card" | "cancel" | "refund") => {
    if (action === "cancel" && !window.confirm(`Stop renewing? You keep ${TIER_NAME[tier]} until ${day(sub!.period_end)}.`)) return;
    if (action === "refund" && !window.confirm(`Refund your last payment in full? Your plan goes back to ${lastPaid?.kind === "upgrade" ? "Pro" : "Free"} straight away.`)) return;
    setBusy(true); setMsg(null);
    const r = await billingCall("manage", { action });
    setBusy(false);
    if (!r.ok) { setMsg(String(r.data.error ?? "Something went wrong.")); return; }
    if (r.data.url) { window.location.href = String(r.data.url); return; }
    setMsg(action === "cancel" ? `Renewal stopped. ${TIER_NAME[tier]} stays on until ${day(sub!.period_end)}.` : "Refund requested. It reaches your card in a few days.");
    load();
  };

  if (!plan) return <div className="pb"><p className="hint">Loading your plan…</p></div>;

  const pro = q("pro"); const plus = q("pro_plus"); const up = q("pro_plus", "upgrade");
  const usage = plan.page_limit == null ? `${plan.pages_used} pages · unlimited` : `${plan.pages_used} of ${plan.page_limit} pages`;

  return (
    <div className="pb">
      {tier === "free" || !live ? (
        <>
          <div className="ac-plan">
            <span className="ac-txt"><b>Free plan</b><small>{usage}{plan.legacy_pages ? ` · ${plan.legacy_pages} earlier ${plan.legacy_pages === 1 ? "page stays" : "pages stay"} free forever` : ""}<br />Photos and videos kept 30 days after each celebration</small></span>
            <em className="ac-soon">You</em>
          </div>
          <p className="pb-sec">Upgrade · billed yearly</p>
          <PlanCard name="Pro" price={pro ? money(pro.amount, pro.currency) : "…"} perks={["Photos and videos kept forever", "Up to 10 celebration pages", "Premium themes"]}
            cta="Choose Pro" onChoose={() => setPay({ tier: "pro", kind: "new" })} />
          <PlanCard name="Pro Plus" best price={plus ? money(plus.amount, plus.currency) : "…"} perks={["Everything in Pro", "Unlimited celebration pages", "Videos up to 2 minutes (Free and Pro: 60 s)"]}
            cta="Choose Pro Plus" onChoose={() => setPay({ tier: "pro_plus", kind: "new" })} />
          {pro && pro.currency !== "ZAR" && <p className="hint pb-note">Prices for your region. Your card is charged in rand (about R{(pro.amountCents / 100).toFixed(0)} for Pro), so your bank may show a slightly different amount.</p>}
        </>
      ) : (
        <>
          <div className="ac-plan">
            <span className="ac-txt"><b>{TIER_NAME[sub!.tier]}</b>
              <small>{sub!.status === "active" && sub!.mode === "renew" ? `Renews ${day(sub!.period_end)}` : `Until ${day(sub!.period_end)}`}{sub!.card_last4 ? ` · card •••• ${sub!.card_last4}` : ""} · {usage}</small></span>
            <em className={`ac-soon ${sub!.status === "past_due" ? "warn" : "on"}`}>{sub!.status === "past_due" ? "Payment due" : sub!.status === "active" ? "Active" : "Not renewing"}</em>
          </div>
          {sub!.tier === "pro" && up && (
            <button type="button" className="pb-up" onClick={() => setPay({ tier: "pro_plus", kind: "upgrade" })}>
              <b>Go Pro Plus for {money(up.amount, up.currency)}</b>
              <small>{settings?.upgrade_discount_pct ?? 50}% off the difference · keeps your renewal date · unlimited pages, 2-minute videos</small>
            </button>
          )}
          {sub!.mode === "renew" && sub!.status !== "cancelled" && sub!.status !== "non_renewing" && <>
            <button type="button" className="ac-row" disabled={busy} onClick={() => act("card")}><span className="ac-txt"><b>Change card</b><small>Opens Paystack&apos;s secure page</small></span></button>
            <button type="button" className="ac-row" disabled={busy} onClick={() => act("cancel")}><span className="ac-txt"><b>Stop renewing</b><small>Keep your plan until {day(sub!.period_end)}</small></span></button>
          </>}
          {(sub!.mode === "once" || sub!.status !== "active") && (
            <button type="button" className="ac-row" onClick={() => setPay({ tier: sub!.tier, kind: "new" })}><span className="ac-txt"><b>Renew for another year</b><small>Adds a year after {day(sub!.period_end)}</small></span></button>
          )}
          {canRefund && <button type="button" className="ac-row" disabled={busy} onClick={() => act("refund")}><span className="ac-txt"><b>Refund</b><small>Full refund within {REFUND_DAYS} days of paying</small></span></button>}
        </>
      )}
      <button type="button" className="ac-row" aria-expanded={showHistory} onClick={() => setShowHistory(!showHistory)}>
        <span className="ac-txt"><b>Billing history</b><small>{history.length ? `${history.length} payment${history.length === 1 ? "" : "s"}` : "No payments yet"}</small></span>
      </button>
      {showHistory && history.length > 0 && (
        <ul className="pb-hist">
          {history.map((h) => (
            <li key={h.reference}><span>{h.paid_at ? day(h.paid_at) : day(h.created_at)} · {h.kind === "upgrade" ? "Upgrade to " : ""}{TIER_NAME[h.tier]}</span>
              <b>{h.status === "refunded" ? "Refunded" : `R${(h.amount_cents / 100).toFixed(2)}`}</b></li>
          ))}
        </ul>
      )}
      {msg && <p className="hint pb-msg" role="status">{msg}</p>}
      {pay && <PaySheet tier={pay.tier} kind={pay.kind} renewing={sub?.mode === "renew" && live} q={q(pay.tier, pay.kind)} onClose={() => setPay(null)} />}
    </div>
  );
}

function PlanCard({ name, price, perks, cta, onChoose, best }: { name: string; price: string; perks: string[]; cta: string; onChoose: () => void; best?: boolean }) {
  return (
    <div className={`pb-card${best ? " best" : ""}`}>
      <div className="pb-top"><b>{name}{best && <em className="pb-best">Best value</em>}</b><span><b>{price}</b><small> /year</small></span></div>
      <ul>{perks.map((p) => <li key={p}>{p}</li>)}</ul>
      <button type="button" className={best ? "ps-go" : "ghost-sm wide"} onClick={onChoose}>{cta}</button>
    </div>
  );
}

function PaySheet({ tier, kind, renewing, q, onClose }: { tier: PaidTier; kind: "new" | "upgrade"; renewing: boolean; q: ReturnType<typeof quote>; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>("renew");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const price = q ? money(q.amount, q.currency) : "…";
  const go = async () => {
    setBusy(true); setErr(null);
    const r = await billingCall("checkout", { tier, mode: kind === "upgrade" ? (renewing ? "renew" : "once") : mode, kind, tz: deviceTimeZone() });
    if (!r.ok || !r.data.url) { setBusy(false); setErr(String(r.data.error ?? "Couldn't start the payment.")); return; }
    window.location.href = String(r.data.url);
  };
  return (
    <Sheet title={kind === "upgrade" ? `Upgrade to Pro Plus · ${price}` : `${TIER_NAME[tier]} · ${price} a year`}
      sub={kind === "upgrade" ? "For the rest of your current year. Your renewal date stays the same." : "How would you like to pay?"} onClose={onClose}
      foot={<button type="button" className="ps-go" disabled={busy || !q} onClick={go}>{busy ? "Opening secure checkout…" : "Continue to secure checkout"}</button>}>
      {kind === "new" && (
        <div className="pb-modes" role="radiogroup" aria-label="How to pay">
          <button type="button" role="radio" aria-checked={mode === "renew"} className="pb-mode" onClick={() => setMode("renew")}>
            <b>Card · renews every year</b><small>Nothing to remember. Stop any time in Plan &amp; billing.</small></button>
          <button type="button" role="radio" aria-checked={mode === "once"} className="pb-mode" onClick={() => setMode("once")}>
            <b>Pay for one year</b><small>Card, Capitec Pay or EFT. We&apos;ll remind you 30 and 7 days before it ends.</small></button>
        </div>
      )}
      {kind === "upgrade" && renewing && <p className="hint">Your card renews at the Pro Plus price from your next renewal date.</p>}
      {q && q.currency !== "ZAR" && <p className="hint">Charged in rand: R{(q.amountCents / 100).toFixed(2)}.</p>}
      <p className="hint pb-safe">🔒 Payments by Paystack · Wish Well never sees your card · Full refund within {REFUND_DAYS} days</p>
      {err && <p className="errors">{err}</p>}
    </Sheet>
  );
}
