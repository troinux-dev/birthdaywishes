"use client";

import { useEffect, useRef, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { claimCard, dueToAsk, guestRemind, markAsked, pushSupported, remindKey, wishedKey } from "@/lib/push";

/**
 * Guests who left a wish here (this browser) get a gentle card when they come back: a notification on the
 * big day and when the Memories are ready, 48 hours later. No account. Comes back every 5 days until it's on,
 * stops once the Memories have begun. Right after leaving a wish, the sealed card already offers Remind me.
 */
export default function GuestRemindCard() {
  const { birthday, truePhase, settings } = useBirthday();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const loadedAt = useRef(Date.now());
  const slug = birthday?.slug ?? "";
  const asked = `ww:remind-asked:${slug}`;
  useEffect(() => {
    if (!slug || truePhase === "memories" || !pushSupported() || Notification.permission === "denied") return;
    try {
      const wished = Number(localStorage.getItem(wishedKey(slug)) || 0);
      if (!wished || wished > loadedAt.current || localStorage.getItem(remindKey(slug))) return;
    } catch { return; }
    if (!dueToAsk(asked)) return;
    const t = setTimeout(() => {
      try { if (localStorage.getItem(remindKey(slug))) return; } catch { return; }
      if (!claimCard()) return;
      markAsked(asked);
      setShow(true);
    }, 6000);
    return () => clearTimeout(t);
  }, [slug, truePhase, asked]);
  if (!show) return null;
  const name = settings.firstName || "the birthday star";
  const bigDayPast = truePhase === "celebration";
  const on = async () => {
    setBusy(true);
    const r = await guestRemind(slug);
    setBusy(false);
    if (r === "on") { setMsg(bigDayPast ? "Done. We’ll let you know when the Memories are ready." : `Done. We’ll let you know on ${name}’s big day, and when the Memories are ready.`); setTimeout(() => setShow(false), 3000); }
    else if (r === "denied") { setMsg("Notifications are blocked for this site in your browser settings."); setTimeout(() => setShow(false), 4000); }
    else if (r === "closed") setShow(false);
    else if (r === "error") setMsg("That didn’t work. Please try again later.");
    else setShow(false);
  };
  return (
    <div className="ntf ntf-guest" role="dialog" aria-label={`Get notified about ${name}'s birthday`}>
      <div className="ntf-top">
        <span className="ntf-ico" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21a2 2 0 0 0 4 0" /></svg>
        </span>
        <span className="ntf-txt">
          <b>{bigDayPast ? `Want to see ${name}’s Memories?` : `See your wish on ${name}’s big day`}</b>
          <small>{msg ?? (bigDayPast
            ? "Get one notification when the Memories are ready, 48 hours after the big day. No account needed."
            : "Get a notification when the wishes open, and one when the Memories are ready 48 hours later. No account needed.")}</small>
        </span>
      </div>
      {!msg && (
        <div className="ntf-btns">
          <button type="button" className="ntf-no" onClick={() => setShow(false)}>Not now</button>
          <button type="button" className="ntf-go" disabled={busy} onClick={on}>{busy ? "Turning on…" : "Notify me"}</button>
        </div>
      )}
    </div>
  );
}
