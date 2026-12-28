"use client";

import { useEffect, useState } from "react";
import { useBirthday } from "../BirthdayProvider";
import { useAuth } from "../AuthProvider";
import Sheet from "./Sheet";
import { Icon } from "../app/icons";
import { siteOrigin } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { span } from "../app/data";

type Pending = { to_email: string; expires_at: string; keep_copy: boolean };
type Made = Pending & { token: string };

/** The link and a short note on what it does, so whoever receives it knows how to use it. */
export function transferMessage(o: { from: string; page: string; email: string; url: string }) {
  return `${o.from ? `${o.from} is` : "I’m"} giving you ${o.page}’s birthday page on Wish Well, with every photo, video and wish.\n\n`
    + `To accept: open this link, sign in (or sign up) with ${o.email}, then tap “Accept the page”. `
    + `It only works for that email, works once, and expires in 24 hours.\n\n${o.url}`;
}

/**
 * Transfer page (board 29): the owner types the new owner's email, chooses whether to keep a
 * view-only copy, and gets a one-use link shown here only. Wish Well never sends it anywhere.
 */
export default function TransferSheet({ onClose }: { onClose: () => void }) {
  const { birthday } = useBirthday();
  const { session } = useAuth();
  const b = birthday!;
  const [email, setEmail] = useState("");
  const [keep, setKeep] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [made, setMade] = useState<Made | null>(null);
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    supabase().rpc("my_transfers").then(({ data }) => {
      const p = ((data ?? []) as (Pending & { birthday_id: string; status: string })[]).find((x) => x.birthday_id === b.id && x.status === "pending");
      setPending(p ?? null); setLoaded(true);
    });
  }, [b.id]);

  const from = ((session?.user.user_metadata?.full_name as string | undefined) ?? "").trim().split(" ")[0];
  const page = `${b.firstName}${b.lastName ? ` ${b.lastName}` : ""}`;
  const url = made ? `${siteOrigin()}/t/${made.token}` : "";
  const message = made ? transferMessage({ from, page, email: made.to_email, url }) : "";

  const create = async () => {
    setBusy(true); setErr(null);
    const { data, error } = await supabase().rpc("create_page_transfer", { p_birthday_id: b.id, p_email: email, p_keep_copy: keep });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    setMade(data as Made); setPending(null);
  };
  const cancel = async () => {
    setBusy(true);
    await supabase().rpc("cancel_page_transfer", { p_birthday_id: b.id });
    setBusy(false); setMade(null); setPending(null);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* not allowed */ }
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: `${page}’s Wish Well page`, text: message }); return; } catch { return; } }
    copy();
  };

  if (made) {
    return (
      <Sheet title="Your transfer link" sub={`Send it to the new owner yourself: WhatsApp, a text, anything. Wish Well doesn’t send it anywhere.`} onClose={onClose}
        foot={<>
          <button type="button" className="ps-go" onClick={onClose}>Done</button>
          <button type="button" className="ps-danger" disabled={busy} onClick={cancel}>Cancel transfer</button>
        </>}>
        <div className="tr-link">
          <div className="tr-link-top">
            <span className="tr-link-ico"><Icon name="link" size={20} /></span>
            <span><b>{url.replace(/^https?:\/\//, "").slice(0, 30)}…</b><small>One use · for {made.to_email} only</small></span>
          </div>
          <div className="tr-link-btns">
            <button type="button" className="tr-share" onClick={share}><Icon name="share" size={17} />Share</button>
            <button type="button" className="tr-copy" onClick={copy}><Icon name="link" size={17} />{copied ? "Copied" : "Copy"}</button>
          </div>
        </div>
        <div className="tr-preview">
          <p className="tr-k">WHAT THEY’LL GET</p>
          <p className="tr-msg">{message}</p>
        </div>
        <ul className="tr-facts">
          <li><Icon name="lock" size={17} />Only works for <b>{made.to_email}</b></li>
          <li><Icon name="clock" size={17} />Expires in <b>{span(Date.parse(made.expires_at) - Date.now())}</b></li>
          <li><Icon name="eye" size={17} />{made.keep_copy ? "You’ll keep it, view only" : "It will leave your account"}</li>
          <li><i className="tr-wait" aria-hidden />Waiting for them to accept</li>
        </ul>
      </Sheet>
    );
  }

  if (pending) {
    return (
      <Sheet title="Transfer page" sub="A transfer link is waiting to be accepted." onClose={onClose}
        foot={<>
          <button type="button" className="ps-go" disabled={busy} onClick={() => setPending(null)}>Make a new link</button>
          <button type="button" className="ps-danger" disabled={busy} onClick={cancel}>Cancel transfer</button>
        </>}>
        <ul className="tr-facts">
          <li><Icon name="lock" size={17} />For <b>{pending.to_email}</b></li>
          <li><Icon name="clock" size={17} />Expires in <b>{span(Date.parse(pending.expires_at) - Date.now())}</b></li>
          <li><Icon name="eye" size={17} />{pending.keep_copy ? "You’ll keep it, view only" : "It will leave your account"}</li>
          <li><i className="tr-wait" aria-hidden />Waiting for them to accept</li>
        </ul>
        <p className="ps-sub">For safety the link is shown only once. Lost it? Make a new link: the old one stops working.</p>
      </Sheet>
    );
  }

  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  return (
    <Sheet title={`Give ${b.firstName}’s page to someone`} sub="They become the owner, with every photo, video and wish. The guest link stays the same." onClose={onClose}
      foot={<button type="button" className="ps-go" disabled={!valid || busy || !loaded} onClick={create}>{busy ? "Creating…" : "Create transfer link"}</button>}>
      <label className="fld">New owner’s email
        <input type="email" inputMode="email" autoComplete="off" maxLength={254} value={email} onChange={(e) => { setEmail(e.target.value); setErr(null); }} placeholder="name@example.com" />
        <span className="fld-help">The link only works when signed in with this email.</span>
      </label>
      <p className="tr-k">AFTER THE TRANSFER, YOU</p>
      <div className="tr-choice" role="radiogroup" aria-label="After the transfer">
        <button type="button" role="radio" aria-checked={keep} className={keep ? "on" : ""} onClick={() => setKeep(true)}>
          <i aria-hidden /><span><b>Keep it, view only</b><small>Stays on your Home, then in Memories after the day. You can watch and leave a wish, but not edit.</small></span>
        </button>
        <button type="button" role="radio" aria-checked={!keep} className={!keep ? "on" : ""} onClick={() => setKeep(false)}>
          <i aria-hidden /><span><b>Remove it from my account</b><small>It leaves your Home and Memories completely.</small></span>
        </button>
      </div>
      <p className="tr-undo"><Icon name="info" size={17} />You’ll stop managing this page once they accept. You can undo it for 24 hours.</p>
      {err && <p className="errors" role="alert">{err}</p>}
    </Sheet>
  );
}
