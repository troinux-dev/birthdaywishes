"use client";

import { useEffect, useState } from "react";
import { STATUS_MAX_CHARS, STATUS_MAX_LINES, facebookLink, inviteMessage, statusFit, whatsappLink, type SharePhase } from "@/lib/share";

type Props = { name: string; url: string; slug: string; phase: SharePhase; onClose: () => void };

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/**
 * Share a birthday page with the invite template and its link.
 * Phones get their own share menu (WhatsApp status, Facebook, Instagram…); every option is also a button.
 */
export default function ShareSheet({ name, url, slug, phase, onClose }: Props) {
  const [text, setText] = useState(() => inviteMessage(name, url, phase));
  const [note, setNote] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && !!navigator.share);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const flash = (m: string) => { setNote(m); setTimeout(() => setNote((x) => (x === m ? null : x)), 4000); };

  // Instagram stories: a picture with a QR code of the page (no link sticker needed).
  const story = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/b/${slug}/story-image`);
      const blob = await res.blob();
      const file = new File([blob], `wishwell-${slug}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        flash("Pick Instagram, then Story. Friends scan the QR code to open the page.");
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        flash("Story picture saved. Post it to your Instagram story; friends scan the QR code to open the page.");
      }
    } catch {
      flash("Couldn’t make the story picture. Try again.");
    }
    setBusy(false);
  };

  return (
    <div className="sheet-wrap" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet share-sheet" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <button className="sheet-x" onClick={onClose} aria-label="Close">×</button>
        <h2 id="share-title">Invite friends to wish</h2>
        <p className="sheet-sub">This message and the page link are ready to send. You can change the words first.</p>
        <label className="sheet-label">Your message
          <textarea className="share-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <StatusFit text={text} />
        <div className="share-grid">
          {canShare && (
            <button type="button" className="share-opt primary" onClick={async () => {
              try { await navigator.share({ text }); } catch { /* closed */ }
            }}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
              <span>Share…<small>WhatsApp status, Facebook, more</small></span>
            </button>
          )}
          <a className="share-opt wa" href={whatsappLink(text)} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8Z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.6-2-1-1 .8c-1-.5-1.7-1.2-2.2-2.2l.8-1-1-2Z" /></svg>
            <span>WhatsApp<small>Chat, group or status</small></span>
          </a>
          <button type="button" className="share-opt fb" onClick={async () => {
            await copy(text);
            window.open(facebookLink(url), "_blank", "noopener,noreferrer,width=640,height=640");
            flash("Message copied. Paste it into your Facebook post.");
          }}>
            <svg viewBox="0 0 24 24" aria-hidden><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8Z" /></svg>
            <span>Facebook<small>Post or story</small></span>
          </button>
          <button type="button" className="share-opt ig" disabled={busy} onClick={story}>
            <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" /></svg>
            <span>{busy ? "Making picture…" : "Instagram story"}<small>Story picture with a QR code</small></span>
          </button>
          <button type="button" className="share-opt" onClick={async () => flash((await copy(text)) ? "Message and link copied ✓" : "Couldn’t copy. Select the message and copy it.")}>
            <svg viewBox="0 0 24 24" aria-hidden><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>
            <span>Copy message<small>With the link</small></span>
          </button>
        </div>
        {note && <p className="share-note" role="status">{note}</p>}
      </div>
    </div>
  );
}

/** WhatsApp status allows fewer than 10 lines and 700 characters. */
function StatusFit({ text }: { text: string }) {
  const f = statusFit(text);
  return (
    <p className={`share-fit ${f.ok ? "" : "over"}`} aria-live="polite">
      {f.ok ? "Fits a WhatsApp status" : "Too long for a WhatsApp status"} · {f.chars}/{STATUS_MAX_CHARS} characters · {f.lines}/{STATUS_MAX_LINES} lines
    </p>
  );
}
