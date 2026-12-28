"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { SignInForm, useAuth } from "@/components/AuthProvider";
import AppShell from "@/components/app/AppShell";
import { Icon } from "@/components/app/icons";
import LogoMark from "@/components/LogoMark";
import { BRAND } from "@/lib/brand";
import { TRANSFER_KEY } from "@/lib/links";
import { isConfigured, supabase } from "@/lib/supabase";
import { shortDate } from "@/lib/time";
import { themeById } from "@/lib/themes";

type Peek = {
  state: "signin" | "invalid" | "expired" | "used" | "cancelled" | "wrong_account" | "unverified" | "own" | "blocked" | "ok";
  to?: string; me?: string; from?: string; keep_copy?: boolean; mine?: boolean; slug?: string | null;
  page?: { first_name: string; last_name: string; celebrate_on: string; theme: string; slug: string; wishes: number; media: number };
};


/** The magic link: /t/<token>. Only the invited email can accept it (board 29, screens 4 and 4b). */
export default function TransferLink() {
  const { token } = useParams<{ token: string }>();
  const { session, authReady } = useAuth();
  const router = useRouter();
  const [peek, setPeek] = useState<Peek | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ slug: string; first_name: string } | null>(null);

  const load = useCallback(async () => {
    if (!isConfigured) return;
    const { data, error } = await supabase().rpc("peek_page_transfer", { p_token: token });
    setPeek(error ? { state: "invalid" } : (data as Peek));
  }, [token]);
  useEffect(() => {
    try { localStorage.setItem(TRANSFER_KEY, JSON.stringify({ token, at: Date.now() })); } catch { /* private mode */ }
  }, [token]);
  useEffect(() => { if (authReady && session) load(); }, [authReady, session, load]);
  useEffect(() => {
    // Finished with this link one way or another: stop bringing the user back to it.
    if (peek && peek.state !== "signin" && peek.state !== "ok" && peek.state !== "unverified") { try { localStorage.removeItem(TRANSFER_KEY); } catch { /* */ } }
  }, [peek]);

  if (!authReady) return <main className="app" />;
  if (!session) {
    return (
      <main className="auth-brand">
        <div className="ab-glow" aria-hidden />
        <div className="ab-scroll">
          <div className="ab-grid">
            <section className="ab-intro">
              <p className="ab-logo"><LogoMark size={56} animate /><span>{BRAND.name}</span></p>
              <h1>A birthday page <span>for you.</span></h1>
              <p className="ab-sub">Someone is giving you their Wish Well page, with every photo, video and wish. Sign in, or create an account, with the email it was sent for. Then you can accept it.</p>
            </section>
            <section className="ab-card"><SignInForm heading initial="signin" /></section>
          </div>
        </div>
      </main>
    );
  }

  const accept = async () => {
    setBusy(true); setErr(null);
    const { data, error } = await supabase().rpc("accept_page_transfer", { p_token: token });
    setBusy(false);
    if (error) { setErr(error.message); load(); return; }
    try { localStorage.removeItem(TRANSFER_KEY); } catch { /* */ }
    setDone(data as { slug: string; first_name: string });
  };
  const switchAccount = async () => { await supabase().auth.signOut(); };

  return (
    <AppShell tab={null} requireAuth={false} title={<h1>A page <span>for you</span></h1>}>
      <div className="tr-page">
        {done ? (
          <div className="tr-done" role="status">
            <span className="tr-done-ico"><Icon name="check" size={30} stroke={3} /></span>
            <h2>It’s yours now 🎉</h2>
            <p>{done.first_name}’s page is on your Home with every photo, video and wish. The link guests have still works.</p>
            <button type="button" className="ps-go" onClick={() => router.push(`/b/${done.slug}`)}>Open my page</button>
          </div>
        ) : !peek ? <p className="hint">Checking the link…</p> : peek.state === "ok" && peek.page ? (
          <>
            <p className="tr-k">A PAGE FOR YOU</p>
            <h2 className="tr-h">{peek.from} is giving you a page</h2>
            <p className="tr-p">Accept it and you become the owner. You can edit, upload and invite.</p>
            <div className="tr-card">
              <div className="tr-card-top" style={{ background: `linear-gradient(135deg, ${themeById(peek.page.theme).swatch[0]}, ${themeById(peek.page.theme).swatch[1] ?? "#08305E"})` }}>
                <b>{peek.page.first_name} {peek.page.last_name}</b>
              </div>
              <div className="tr-card-body">
                <b>{peek.page.first_name}’s birthday · {shortDate(peek.page.celebrate_on)}</b>
                <span>{peek.page.media} photos &amp; videos · {peek.page.wishes} wishes</span>
              </div>
            </div>
            {peek.keep_copy && <p className="tr-undo"><Icon name="eye" size={17} />{peek.from} keeps a view-only copy in their Home and Memories.</p>}
            {err && <p className="errors" role="alert">{err}</p>}
            <div className="tr-actions">
              <button type="button" className="ps-go" disabled={busy} onClick={accept}>{busy ? "Accepting…" : "Accept the page"}</button>
              <Link href="/" className="tr-later" onClick={() => { try { localStorage.removeItem(TRANSFER_KEY); } catch { /* */ } }}>Not now</Link>
            </div>
          </>
        ) : (
          <Problem peek={peek} onSwitch={switchAccount} />
        )}
      </div>
    </AppShell>
  );
}

function Problem({ peek, onSwitch }: { peek: Peek; onSwitch: () => void }) {
  const t: Record<string, [string, React.ReactNode]> = {
    wrong_account: ["This link isn’t for this account", <>You’re signed in as <b>{peek.me}</b>. This page can only go to <b>{peek.to}</b>. Nothing has changed on the page. If it’s you, sign in with that email.</>],
    unverified: ["Verify your email first", <>Open the verification email we sent to <b>{peek.to}</b>, then open this link again.</>],
    expired: ["This link has expired", <>Transfer links last 24 hours. Ask the owner for a new one.</>],
    cancelled: ["This link was cancelled", <>The owner cancelled it or made a new one. Ask them for the latest link.</>],
    used: [peek.mine ? "This page is already yours" : "This link has been used", peek.mine ? <>You accepted it already.</> : <>Each transfer link works once.</>],
    own: ["This is your own transfer link", <>Send it to the new owner. Only <b>{peek.to}</b> can accept it.</>],
    blocked: ["This page can’t be transferred right now", <>Ask the owner to try again later.</>],
    invalid: ["This link isn’t valid", <>Check you copied the whole link, or ask the owner for a new one.</>],
    signin: ["Sign in to continue", <>Sign in with <b>{peek.to}</b>.</>],
  };
  const [title, body] = t[peek.state] ?? t.invalid;
  return (
    <div className="tr-problem" role="alert">
      <span className="tr-problem-ico"><Icon name="lock" size={26} /></span>
      <h2>{title}</h2>
      <p>{body}</p>
      <div className="tr-actions">
        {peek.state === "wrong_account" && <button type="button" className="ps-go" onClick={onSwitch}>Switch account</button>}
        {peek.state === "used" && peek.mine && peek.slug && <Link className="ps-go tr-linkbtn" href={`/b/${peek.slug}`}>Open the page</Link>}
        <Link href="/" className="tr-later">Go to Home</Link>
      </div>
    </div>
  );
}
