"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import AppShell from "@/components/app/AppShell";
import { Icon } from "@/components/app/icons";
import Sheet from "@/components/owner/Sheet";
import { AccountNotificationsRow } from "@/components/app/AccountExtras";
import { InstallRow } from "@/components/app/InstallPrompt";
import { siteOrigin } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { useStuck } from "@/components/app/useStuck";

/** Account: profile, notifications, plan & billing, log out (+ Admin for admins). Board 17. */
export default function AccountPage() {
  return (
    <AppShell tab="acct" title={<h1>Your <span>account</span></h1>}>
      <AccountBody />
    </AppShell>
  );
}

function Row({ icon, title, note, onClick, href, tone, tag }: { icon: string; title: string; note?: string; onClick?: () => void; href?: string; tone?: "admin" | "danger"; tag?: string }) {
  const inner = (
    <>
      <span className="ac-ico"><Icon name={icon} size={20} /></span>
      <span className="ac-txt"><b>{title}</b>{note && <small>{note}</small>}</span>
      {tag && <em className="ac-tag">{tag}</em>}
      <Icon name="chevron" size={16} className="ac-chev" />
    </>
  );
  const cls = `ac-row ${tone ?? ""}`;
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" className={cls} onClick={onClick}>{inner}</button>;
}

function AccountBody() {
  const { session, isAdmin } = useAuth();
  const [plan, setPlan] = useState<string>("free");
  const [editing, setEditing] = useState(false);
  const [signin, setSignin] = useState(false);
  const [queue, setQueue] = useState(0);
  const [meRef, meStuck] = useStuck<HTMLDivElement>(); // name and email stay pinned while you scroll
  const [billing, setBilling] = useState(false); // Plan & billing is folded until tapped // reported pages waiting for an admin
  useEffect(() => {
    if (!isAdmin) return;
    supabase().rpc("admin_reports").then(({ data }) => setQueue(Array.isArray(data) ? data.length : 0));
  }, [isAdmin]);
  const user = session!.user;
  const name = (user.user_metadata?.full_name as string | undefined) ?? "";
  const email = user.email ?? "";
  const google = user.app_metadata?.provider === "google";

  useEffect(() => {
    supabase().from("account_plans").select("plan").eq("user_id", user.id).maybeSingle().then(({ data }) => { if (data?.plan) setPlan(data.plan); });
  }, [user.id]);

  return (
    <div className="ac">
      <div ref={meRef} className={`ac-me${meStuck ? " stuck" : ""}`}>
        <span className="ac-avatar">{(name || email || "?")[0].toUpperCase()}</span>
        <span className="ac-txt"><b>{name || "Add your name"}</b><small>{email} · {google ? "Google sign-in" : "Email sign-in"}</small></span>
        <button type="button" className="ac-edit" onClick={() => setEditing(true)}>Edit</button>
      </div>

      <p className="ac-sec">Profile</p>
      <Row icon="user" title="Name" note="How you appear to guests" onClick={() => setEditing(true)} />
      <Row icon="link" title="Email & sign-in" note={google ? "Signed in with Google" : "Email · change password"} onClick={() => setSignin(true)} />
      <AccountNotificationsRow Row={Row} />
      <InstallRow Row={Row} />

      <button type="button" className="ac-sec ac-fold" aria-expanded={billing} aria-controls="ac-billing" onClick={() => setBilling(!billing)}>
        <span>Plan &amp; billing</span>
        <em>{billing ? "Hide" : plan === "paid" ? "Paid plan" : "Free plan"} <Icon name="chevron" size={14} stroke={2.6} /></em>
      </button>
      {billing && (
        <div id="ac-billing" className="ac-fold-body">
          <div className="ac-plan">
            <span className="ac-txt"><b>{plan === "paid" ? "Paid plan" : "Free plan"}</b><small>{plan === "paid" ? "Thank you for supporting Wish Well" : "Up to 25 pages · all themes"}</small></span>
            <em className="ac-soon">{plan === "paid" ? "Active" : "Upgrade · soon"}</em>
          </div>
          <Row icon="grid" title="Billing history" note="No payments yet" onClick={() => {}} />
          <Row icon="card" title="Payment method" note="Added when subscriptions launch" onClick={() => {}} />
        </div>
      )}

      <div className="ac-gap" />
      {isAdmin && <Row icon="shield" title="Admin" note="Admins only: overview, accounts, finance, reports" href={queue ? "/admin?tab=reports" : "/admin"} tone="admin" tag={queue ? `${queue} to review` : undefined} />}
      <Row icon="logout" title="Log out" tone="danger" onClick={async () => { await supabase().auth.signOut(); window.location.href = `${siteOrigin()}/`; }} />
      <p className="ac-version">Wish Well {process.env.NEXT_PUBLIC_APP_VERSION}</p>

      {editing && <NameSheet initial={name} onClose={() => setEditing(false)} />}
      {signin && <SignInSheet email={email} google={google} onClose={() => setSignin(false)} />}
    </div>
  );
}

function NameSheet({ initial, onClose }: { initial: string; onClose: () => void }) {
  const [v, setV] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Sheet title="Your name" sub="Shown to guests on pages you make." onClose={onClose}
      foot={<button type="button" className="ps-go" disabled={busy || !v.trim()} onClick={async () => {
        setBusy(true);
        const { error } = await supabase().auth.updateUser({ data: { full_name: v.trim() } });
        setBusy(false);
        if (error) setErr(error.message); else onClose();
      }}>Save</button>}>
      <label className="fld">Full name<input maxLength={80} value={v} onChange={(e) => setV(e.target.value)} autoFocus /></label>
      {err && <p className="errors">{err}</p>}
    </Sheet>
  );
}

function SignInSheet({ email, google, onClose }: { email: string; google: boolean; onClose: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Sheet title="Email & sign-in" onClose={onClose} foot={<button type="button" className="ps-go" onClick={onClose}>Done</button>}>
      <div className="ps-link"><Icon name="user" size={16} /><span><b>{email}</b><small>{google ? "You sign in with Google" : "You sign in with this email and a password"}</small></span></div>
      {!google && (
        <button type="button" className="ghost-sm wide" onClick={async () => {
          const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: `${siteOrigin()}/` });
          setMsg(error ? error.message : "Check your inbox for a link to choose a new password.");
        }}>Email me a link to change my password</button>
      )}
      {msg && <p className="hint">{msg}</p>}
    </Sheet>
  );
}
