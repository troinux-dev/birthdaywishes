"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { money, rateToZar, REGIONS, type BillingSettings, type PaidTier, type PriceRow, type Region } from "@/lib/billing/plans";

/**
 * Admin › Finance › Pricing (board 35 screen 6, #130). Local (South Africa, rand) and global prices per
 * region, the Pro → Pro Plus upgrade discount (%) and the rand exchange rates Paystack charges at.
 * Saved through admin_set_pricing, which checks every value and logs the change.
 */
type Change = { id: number; changed_at: string; apply_to_renewals: boolean; before: { prices: PriceRow[]; settings: BillingSettings }; after: { prices: PriceRow[]; settings: BillingSettings } };
const key = (r: Region, t: PaidTier) => `${r}:${t}`;
const NUM = /^\d{1,6}(\.\d{1,2})?$/;

export default function AdminPricing() {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [pct, setPct] = useState("50");
  const [rates, setRates] = useState({ zar_per_usd: "", zar_per_gbp: "", zar_per_eur: "" });
  const [renewals, setRenewals] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [changes, setChanges] = useState<Change[] | null>(null);
  const [foreign, setForeign] = useState(0);

  const load = useCallback(async () => {
    const sb = supabase();
    const [p, s, f] = await Promise.all([
      sb.from("billing_prices").select("region,tier,currency,amount"),
      sb.from("billing_settings").select("upgrade_discount_pct,zar_per_usd,zar_per_gbp,zar_per_eur").maybeSingle(),
      sb.from("billing_checkouts").select("reference", { count: "exact", head: true }).eq("region", "za").eq("status", "paid").not("card_country", "is", null).neq("card_country", "ZA"),
    ]);
    const v: Record<string, string> = {};
    for (const r of (p.data ?? []) as PriceRow[]) v[key(r.region, r.tier)] = String(Number(r.amount));
    setVals(v);
    if (s.data) {
      setPct(String(s.data.upgrade_discount_pct));
      setRates({ zar_per_usd: String(Number(s.data.zar_per_usd)), zar_per_gbp: String(Number(s.data.zar_per_gbp)), zar_per_eur: String(Number(s.data.zar_per_eur)) });
    }
    setForeign(f.count ?? 0);
  }, []);
  useEffect(() => { load(); }, [load]);

  const settings: BillingSettings = { upgrade_discount_pct: Number(pct), zar_per_usd: Number(rates.zar_per_usd), zar_per_gbp: Number(rates.zar_per_gbp), zar_per_eur: Number(rates.zar_per_eur) };
  const bad = Object.values(vals).some((v) => !NUM.test(v) || Number(v) <= 0) || !/^(100|\d{1,2})$/.test(pct) || Object.values(rates).some((v) => !/^\d{1,3}(\.\d{1,4})?$/.test(v) || Number(v) <= 0);

  const save = async () => {
    setBusy(true); setMsg(null);
    const prices = REGIONS.flatMap((r) => (["pro", "pro_plus"] as PaidTier[]).map((t) => ({ region: r.id, tier: t, amount: Number(vals[key(r.id, t)]) })));
    const { error } = await supabase().rpc("admin_set_pricing", { p: { prices, settings }, p_apply_to_renewals: renewals });
    setBusy(false);
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Prices saved. New checkouts use them straight away." });
    if (!error) { load(); if (changes) loadHistory(); }
  };
  const loadHistory = async () => {
    const { data } = await supabase().from("billing_price_changes").select("id,changed_at,apply_to_renewals,before,after").order("changed_at", { ascending: false }).limit(20);
    setChanges((data ?? []) as Change[]);
  };

  const field = (r: Region, t: PaidTier, cur: string) => (
    <label className="adm-price"><span>{cur}</span>
      <input inputMode="decimal" aria-label={`${REGIONS.find((x) => x.id === r)!.label} ${t === "pro" ? "Pro" : "Pro Plus"}`} maxLength={9} value={vals[key(r, t)] ?? ""}
        onChange={(e) => setVals({ ...vals, [key(r, t)]: e.target.value.replace(/[^\d.]/g, "") })} /></label>
  );
  const row = (r: (typeof REGIONS)[number]) => {
    const a = Number(vals[key(r.id, "pro")]), b = Number(vals[key(r.id, "pro_plus")]);
    const z = (n: number) => `R${Math.round(n * rateToZar(r.currency, settings))}`;
    const up = (b - a) * (100 - Number(pct)) / 100;
    return (
      <tr key={r.id}>
        <th scope="row">{r.label}<small>{r.currency === "ZAR" ? "Charged in rand" : `Charged ≈ ${z(a)} / ${z(b)}`}</small></th>
        <td>{field(r.id, "pro", r.currency)}</td><td>{field(r.id, "pro_plus", r.currency)}</td>
        <td className="num">{up > 0 ? money(Math.round(up * 100) / 100, r.currency) : "–"}</td>
      </tr>
    );
  };

  return (
    <section className="adm-card adm-pricing">
      <header className="adm-row-head"><h3>Pricing</h3><small className="adm-hint">Yearly plans · region from each visitor&apos;s time zone</small></header>
      <div className="adm-table-wrap"><table className="adm-table">
        <thead><tr><th>Local · South Africa</th><th>Pro</th><th>Pro Plus</th><th className="num">Upgrade</th></tr></thead>
        <tbody>{REGIONS.filter((r) => r.id === "za").map(row)}</tbody>
        <thead><tr><th>Global</th><th>Pro</th><th>Pro Plus</th><th className="num">Upgrade</th></tr></thead>
        <tbody>{REGIONS.filter((r) => r.id !== "za").map(row)}</tbody>
      </table></div>
      <div className="adm-price-set">
        <label className="adm-price"><span>Upgrade Pro → Pro Plus: % off the price gap</span><input inputMode="numeric" maxLength={3} value={pct} onChange={(e) => setPct(e.target.value.replace(/\D/g, ""))} aria-label="Upgrade discount percent" /><em>%</em></label>
        <label className="adm-price"><span>1 US$ = R</span><input inputMode="decimal" maxLength={8} value={rates.zar_per_usd} onChange={(e) => setRates({ ...rates, zar_per_usd: e.target.value.replace(/[^\d.]/g, "") })} /></label>
        <label className="adm-price"><span>1 £ = R</span><input inputMode="decimal" maxLength={8} value={rates.zar_per_gbp} onChange={(e) => setRates({ ...rates, zar_per_gbp: e.target.value.replace(/[^\d.]/g, "") })} /></label>
        <label className="adm-price"><span>1 € = R</span><input inputMode="decimal" maxLength={8} value={rates.zar_per_eur} onChange={(e) => setRates({ ...rates, zar_per_eur: e.target.value.replace(/[^\d.]/g, "") })} /></label>
      </div>
      <p className="adm-hint">Paystack charges South African accounts in rand, so global prices are charged at these rates.</p>
      <label className="adm-check"><input type="checkbox" checked={renewals} onChange={(e) => setRenewals(e.target.checked)} /> Also apply to current subscribers at their next renewal (they&apos;re told 30 days before)</label>
      <div className="adm-actions">
        <button type="button" className="adm-save" disabled={busy || bad} onClick={save}>{busy ? "Saving…" : "Save prices"}</button>
        <button type="button" className="adm-ghost" onClick={() => (changes ? setChanges(null) : loadHistory())}>{changes ? "Hide history" : "History"}</button>
      </div>
      {bad && <p className="adm-warn">Prices need a number above 0 with at most 2 decimals; the upgrade discount must be 0–100.</p>}
      {msg && <p className={msg.ok ? "adm-hint" : "adm-warn"} role="status">{msg.text}</p>}
      {foreign > 0 && <p className="adm-warn">{foreign} payment{foreign === 1 ? "" : "s"} on the South African price used a card from another country.</p>}
      {changes && (changes.length ? (
        <ul className="adm-changes">{changes.map((c) => <li key={c.id}><b>{new Date(c.changed_at).toLocaleString("en-ZA")}</b> · {diff(c)}{c.apply_to_renewals ? " · applied to renewals" : ""}</li>)}</ul>
      ) : <p className="adm-hint">No changes yet.</p>)}
    </section>
  );
}

function diff(c: Change): string {
  const out: string[] = [];
  for (const a of c.after.prices ?? []) {
    const b = (c.before.prices ?? []).find((x) => x.region === a.region && x.tier === a.tier);
    if (b && Number(b.amount) !== Number(a.amount)) out.push(`${a.region.toUpperCase()} ${a.tier === "pro" ? "Pro" : "Pro Plus"} ${money(Number(b.amount), a.currency)} → ${money(Number(a.amount), a.currency)}`);
  }
  const sb = c.before.settings, sa = c.after.settings;
  if (sb && sa) {
    if (sb.upgrade_discount_pct !== sa.upgrade_discount_pct) out.push(`upgrade ${sb.upgrade_discount_pct}% → ${sa.upgrade_discount_pct}%`);
    for (const k of ["zar_per_usd", "zar_per_gbp", "zar_per_eur"] as const) if (Number(sb[k]) !== Number(sa[k])) out.push(`${k.slice(-3).toUpperCase()} rate ${Number(sb[k])} → ${Number(sa[k])}`);
  }
  return out.join(", ") || "no change";
}
