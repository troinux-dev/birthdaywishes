"use client";

import { useEffect, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { fireConfetti } from "./Confetti";
import { WISH_COLORS, type WishColor } from "@/lib/types";
import { longDate } from "@/lib/time";
import { shareUrl } from "@/lib/links";
import ShareSheet from "./ShareSheet";
import RemindMe from "./RemindMe";
import { wishedKey } from "@/lib/push";

const NAME_KEY = "bw:guest-name";
const LAST_KEY = "bw:last-wish-at";
const COOLDOWN_MS = 15000;

const read = (k: string) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

/**
 * "Leave a wish" form for anyone with the link. No login needed.
 * During the countdown the wish is sealed: the form turns into a "Wish sealed!" confirmation
 * showing the guest's own wish (they can't read it back from the server until the day).
 */
export default function WishComposer({ onClose, onSent }: { onClose: () => void; onSent?: () => void }) {
  const { addWish, settings, truePhase, birthday, wishCount } = useBirthday();
  const [sealed, setSealed] = useState<{ text: string; from: string; color: WishColor } | null>(null);
  const [text, setText] = useState("");
  const [from, setFrom] = useState("");
  const [color, setColor] = useState<WishColor>("pink");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const max = 400;

  useEffect(() => { setFrom(read(NAME_KEY)); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (sealed && sharing && birthday) {
    return <ShareSheet name={settings.firstName} url={shareUrl(birthday.slug)} slug={birthday.slug} phase={truePhase} onClose={() => setSharing(false)} />;
  }
  if (sealed) {
    return (
      <div className="modal-scrim" onClick={onClose}>
        <div className="sealed-card" role="dialog" aria-labelledby="sealed-title" onClick={(e) => e.stopPropagation()}>
          <svg className="sealed-env" viewBox="0 0 132 104" role="img" aria-label="Sealed envelope">
            <rect x="6" y="18" width="120" height="80" rx="10" />
            <path className="flap" d="M8 24 L66 64 L124 24" />
            <circle cx="66" cy="62" r="17" />
            <path className="heart" d="M66 70 C58 64 57 58 61 56 C63.5 54.6 65.5 56 66 58 C66.5 56 68.5 54.6 71 56 C75 58 74 64 66 70 Z" />
          </svg>
          <h2 id="sealed-title">Wish sealed!</h2>
          <p>
            Your wish for {settings.firstName || "the birthday star"} is safe. It stays hidden until{" "}
            <strong>{birthday ? longDate(birthday.celebrateOn) : "the big day"}</strong>, then appears on the birthday slideshow.
          </p>
          <div className={`sealed-preview w-${sealed.color}`}>
            <p>{sealed.text}</p>
            <small>From {sealed.from} · only you can see this until the day</small>
          </div>
          {birthday && <RemindMe slug={birthday.slug} name={settings.firstName || "the birthday star"} />}
          <p className="sealed-count">You&apos;re one of <strong>{wishCount} {wishCount === 1 ? "wish" : "wishes"}</strong> waiting for {settings.firstName || "them"}</p>
          <div className="sealed-actions">
            <button type="button" className="cta dark" onClick={onClose} autoFocus>Back to the countdown</button>
            <button
              type="button"
              className="sealed-share"
              onClick={() => setSharing(true)}
            >Invite others to wish 🎁</button>
          </div>
        </div>
      </div>
    );
  }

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
          if (birthday) write(wishedKey(birthday.slug), String(Date.now())); // lets the guest reminder card offer itself later
          const r = form.getBoundingClientRect();
          fireConfetti(r.left + r.width / 2, r.top + r.height / 2, 110);
          if (truePhase === "countdown") { setSealed({ text: body, from: name, color }); return; }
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
