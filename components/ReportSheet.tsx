"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export const REPORT_REASONS = [
  { id: "wrong", label: "Wrong or outdated details" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "privacy", label: "Privacy: please remove this page" },
  { id: "other", label: "Something else" },
] as const;

/** A random key for this browser, so one visitor can report a page once a day. Not linked to anyone. */
function visitorKey() {
  try {
    let k = localStorage.getItem("ww-visitor");
    if (!k) { k = crypto.randomUUID(); localStorage.setItem("ww-visitor", k); }
    return k;
  } catch {
    return crypto.randomUUID();
  }
}

export default function ReportSheet({ slug, onClose }: { slug: string; onClose: () => void }) {
  const [reason, setReason] = useState<string>("");
  const [note, setNote] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<"ok" | "limit" | null>(null);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sheet-wrap" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet report-sheet" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <button className="sheet-x" onClick={onClose} aria-label="Close">×</button>
        {done ? (
          <div className="report-done">
            <span className="report-tick" aria-hidden><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" /></svg></span>
            <h2 id="report-title">{done === "ok" ? "Thanks, we’ll take a look" : "Already reported"}</h2>
            <p>{done === "ok"
              ? "An admin will review this page. If you left your email, we may reply."
              : "You’ve already reported this page today, or it has many reports waiting. An admin will review it."}</p>
            <button className="add-btn" onClick={onClose}>Back to the page</button>
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!reason) { setErr("Choose a reason."); return; }
              setBusy(true); setErr(null);
              const { data, error } = await supabase().rpc("report_page", {
                p_slug: slug, p_reason: reason, p_note: note.trim(), p_email: email.trim(), p_visitor: visitorKey(),
              });
              setBusy(false);
              if (error) { setErr(error.message); return; }
              setDone(data === "limit" ? "limit" : "ok");
            }}
          >
            <h2 id="report-title">Report this page</h2>
            <p className="sheet-sub">Tell us what’s wrong. An admin will review it. The page owner won’t see who reported it.</p>
            <div className="report-reasons" role="radiogroup" aria-label="Reason">
              {REPORT_REASONS.map((r, i) => (
                <label key={r.id} className={`report-reason ${reason === r.id ? "on" : ""}`}>
                  <input ref={i === 0 ? first : undefined} type="radio" name="reason" value={r.id}
                    checked={reason === r.id} onChange={() => setReason(r.id)} />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
            <label className="sheet-label">Anything else? (optional)
              <textarea maxLength={1000} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <label className="sheet-label">Your email, if you’d like a reply (optional)
              <input type="email" maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {err && <p className="errors" role="alert">{err}</p>}
            <button className="report-send" disabled={busy || !reason}>{busy ? "Sending…" : "Send report"}</button>
          </form>
        )}
      </div>
    </div>
  );
}
