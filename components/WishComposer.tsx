"use client";

import { useEffect, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { fireConfetti } from "./Confetti";
import { WISH_COLORS, type WishColor } from "@/lib/types";

const NAME_KEY = "bw:guest-name";
const LAST_KEY = "bw:last-wish-at";
const COOLDOWN_MS = 15000;

const read = (k: string) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

/** "Leave a wish" form for anyone with the link. No login needed. */
export default function WishComposer({ onClose, onSent }: { onClose: () => void; onSent?: () => void }) {
  const { addWish, settings } = useBirthday();
  const [text, setText] = useState("");
  const [from, setFrom] = useState("");
  const [color, setColor] = useState<WishColor>("pink");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const max = 400;

  useEffect(() => { setFrom(read(NAME_KEY)); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-scrim" onClick={onClose}>
      <form
        className={`composer w-${color}`}
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget; // read before any await: React clears currentTarget afterwards
          const body = text.trim();
          const name = from.trim();
          if (!body || !name) return;
          const wait = COOLDOWN_MS - (Date.now() - Number(read(LAST_KEY) || 0));
          if (wait > 0) { setErr(`One moment, you can send another wish in ${Math.ceil(wait / 1000)}s.`); return; }
          setBusy(true); setErr(null);
          const error = await addWish({ text: body, from: name, color });
          setBusy(false);
          if (error) { setErr(error); return; }
          write(NAME_KEY, name);
          write(LAST_KEY, String(Date.now()));
          const r = form.getBoundingClientRect();
          fireConfetti(r.left + r.width / 2, r.top + r.height / 2, 110);
          onSent?.();
          onClose();
        }}
      >
        <button type="button" className="x" onClick={onClose} aria-label="Close">×</button>
        <p className="kicker">A wish for {settings.firstName || "the birthday star"}</p>
        <textarea
          autoFocus
          required
          value={text}
          maxLength={max}
          placeholder="Write something from the heart…"
          onChange={(e) => setText(e.target.value)}
          rows={5}
          aria-label="Your wish"
        />
        <div className="composer-row">
          <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Your name" maxLength={60} required aria-label="Your name" />
          <div className="swatches" role="radiogroup" aria-label="Card colour">
            {WISH_COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={c === color} aria-label={c}
                className={`swatch s-${c} ${c === color ? "on" : ""}`} onClick={() => setColor(c)} />
            ))}
          </div>
        </div>
        {err && <p className="composer-err">{err}</p>}
        <div className="composer-foot">
          <small>{text.length}/{max}</small>
          <button type="submit" className="cta dark" disabled={busy || !text.trim() || !from.trim()}>
            {busy ? "Sending…" : "Send my wish 🎉"}
          </button>
        </div>
      </form>
    </div>
  );
}
