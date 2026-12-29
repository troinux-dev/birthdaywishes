"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppShell from "@/components/app/AppShell";
import { billingCall } from "@/components/app/PlanBilling";
import { TIER_NAME, type PaidTier } from "@/lib/billing/plans";

/** Back from Paystack (board 35 screen 3). The plan switches on only once Paystack confirms the payment. */
export default function BillingReturnPage() {
  return (
    <AppShell tab="acct" title={<h1>Account</h1>}>
      <ReturnBody />
    </AppShell>
  );
}

type State = { status: string; tier?: PaidTier; kind?: string; periodEnd?: string | null; error?: string };

function ReturnBody() {
  const [s, setS] = useState<State>({ status: "checking" });
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("reference") ?? new URLSearchParams(window.location.search).get("trxref") ?? "";
    let tries = 0, stop = false;
    const check = async () => {
      const r = await billingCall("confirm", { reference: ref });
      if (stop) return;
      if (!r.ok) { setS({ status: "error", error: String(r.data.error ?? "We couldn't find that payment.") }); return; }
      const st = r.data as unknown as State;
      setS(st);
      if (st.status === "pending" && ++tries < 20) setTimeout(check, 3000);
    };
    check();
    return () => { stop = true; };
  }, []);

  const name = s.tier ? TIER_NAME[s.tier] : "";
  return (
    <div className="ac pb-return">
      {s.status === "paid" ? (
        <div className="pb-done">
          <span className="pb-tick" aria-hidden>✓</span>
          <h2>You&apos;re on {name}</h2>
          <p className="hint">Thank you!{s.periodEnd ? ` ${s.kind === "upgrade" ? "Your plan runs" : "Paid"} until ${new Date(s.periodEnd).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" })}.` : ""} Paystack emails your receipt.</p>
          <ul className="pb-unlocked">
            <li>All photos and videos kept forever</li>
            <li>{s.tier === "pro_plus" ? "Unlimited celebration pages" : "Up to 10 celebration pages"}</li>
            <li>Premium themes</li>
            {s.tier === "pro_plus" && <li>Videos up to 2 minutes</li>}
          </ul>
        </div>
      ) : s.status === "pending" || s.status === "checking" ? (
        <div className="pb-done"><span className="pb-spin" aria-hidden /><h2>Activating…</h2>
          <p className="hint">We switch your plan on as soon as Paystack confirms the payment, usually within seconds. You can leave this page: it finishes on its own.</p></div>
      ) : (
        <div className="pb-done"><h2>{s.status === "failed" ? "The payment didn't go through" : "Something went wrong"}</h2>
          <p className="hint">{s.error ?? "Nothing was charged. You can try again from Account › Plan & billing."}</p></div>
      )}
      <Link href="/account" className="ps-go pb-back">Back to Account</Link>
    </div>
  );
}
