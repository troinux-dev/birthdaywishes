"use client";

import { useEffect, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { NewPasswordForm, SignInForm, useAuth, useCanManage } from "./AuthProvider";
import { isConfigured as configured, supabase } from "@/lib/supabase";
import { ageOn, REACTIONS, WISH_COLORS, type WishColor } from "@/lib/types";
import { addDays, longDate, shortDate, splitDuration } from "@/lib/time";
import { shareUrl } from "@/lib/links";
import ShareSheet from "./ShareSheet";
import ThemePicker from "./ThemePicker";
import MediaManager from "./owner/MediaManager";

export default function Editor() {
  const { editorOpen, setEditorOpen, birthday } = useBirthday();
  const { session, recovery } = useAuth();
  const canManage = useCanManage(birthday?.id);

  useEffect(() => { if (recovery) setEditorOpen(true); }, [recovery, setEditorOpen]);

  useEffect(() => {
    if (!editorOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setEditorOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editorOpen, setEditorOpen]);

  return (
    <>
      <div className={`scrim ${editorOpen ? "show" : ""}`} onClick={() => setEditorOpen(false)} />
      <aside className={`editor ${editorOpen ? "open" : ""}`} aria-hidden={!editorOpen} inert={!editorOpen} aria-label="Customize">
        <header className="editor-head">
          <div>
            <p className="kicker">{canManage ? "Customize" : "Your account"}</p>
            <h2>{canManage ? "Make it theirs" : "Sign in to edit"}</h2>
          </div>
          <button className="x" onClick={() => setEditorOpen(false)} aria-label="Close">×</button>
        </header>

        {!configured ? (
          <section className="ed-section">
            <p className="hint">Supabase isn’t configured. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to the environment and rebuild.</p>
          </section>
        ) : recovery && session ? (
          <section className="ed-section ab-card ab-inline"><NewPasswordForm /></section>
        ) : !session ? (
          <section className="ed-section ab-card ab-inline"><SignInForm /></section>
        ) : !canManage ? (
          <section className="ed-section">
            <p className="hint">You’re signed in as <strong>{session.user.email}</strong>. This page belongs to someone else, so only its owner can change it. You can still leave a wish.</p>
            <a className="add-btn wide" href="/">Make your own birthday page</a>
            <button className="reset" onClick={() => supabase().auth.signOut()}>Sign out</button>
          </section>
        ) : (
          <AdminPanel />
        )}
      </aside>
    </>
  );
}

function AdminPanel() {
  const {
    birthday, updateBirthday, updateTheme, truePhase, media, wishes, addWish, removeWish, setWishHidden, slug,
  } = useBirthday();
  const { session } = useAuth();
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const [msg, setMsg] = useState("");
  const [from, setFrom] = useState("");
  const [color, setColor] = useState<WishColor>("pink");

  if (!birthday) return null;
  const link = shareUrl(slug);

  return (
    <>
      <section className="ed-section">
        <h3><span>01</span> The birthday star</h3>
        <div className="row2">
          <label>First name
            <input value={birthday.firstName} maxLength={60} onChange={(e) => updateBirthday({ firstName: e.target.value })} />
          </label>
          <label>Surname
            <input value={birthday.lastName} maxLength={60} onChange={(e) => updateBirthday({ lastName: e.target.value })} />
          </label>
        </div>
        <label>Date of birth
          <input type="date" value={birthday.birthDate} max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => e.target.value && updateBirthday({ birthDate: e.target.value })} />
          <small>Turning <strong>{ageOn(birthday.birthDate, birthday.celebrateOn)}</strong> on the celebration day. The age is worked out from the date.</small>
        </label>
        <label>Tagline
          <input value={birthday.tagline} maxLength={160} onChange={(e) => updateBirthday({ tagline: e.target.value })} />
          <small>Write <code>{"{age}"}</code> where the age should appear. Changes save automatically.</small>
        </label>
        <div className="share-box">
          <small>Share link</small>
          <div>
            <code>{link.replace(/^https?:\/\//, "")}</code>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" onClick={() => setSharing(true)}>Share</button>
          </div>
        </div>
        {sharing && <ShareSheet name={birthday.firstName} url={link} slug={slug} phase={truePhase} onClose={() => setSharing(false)} />}
      </section>

      <CountdownSettings />

      <section className="ed-section">
        <h3><span>03</span> Theme</h3>
        <ThemePicker
          mode="customize"
          value={birthday.theme}
          options={birthday.themeOptions}
          locked={truePhase === "memories"}
          details={{
            firstName: birthday.firstName, lastName: birthday.lastName, tagline: birthday.tagline,
            age: ageOn(birthday.birthDate, birthday.celebrateOn), dateLabel: longDate(birthday.celebrateOn),
          }}
          onApply={(id, opts) => updateTheme(id, opts)}
          onUseTagline={(tagline) => updateBirthday({ tagline })}
        />
      </section>

      <section className="ed-section">
        <h3><span>04</span> Photos &amp; videos <em>{media.length}</em></h3>
        <MediaManager />
      </section>

      <section className="ed-section">
        <h3><span>05</span> Messages <em>{wishes.length}</em></h3>
        <p className="hint">Anyone with the link can leave a wish from the birthday page. Hide or delete any message here.</p>
        <form
          className="msg-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!msg.trim()) return;
            const err = await addWish({ text: msg.trim(), from: from.trim(), color });
            if (err) alert(err);
            else { setMsg(""); setFrom(""); }
          }}
        >
          <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write a birthday message…" maxLength={400} rows={3} />
          <div className="msg-row">
            <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="From (optional)" maxLength={60} />
            <div className="swatches">
              {WISH_COLORS.map((c) => (
                <button key={c} type="button" aria-label={c} className={`swatch s-${c} ${c === color ? "on" : ""}`} onClick={() => setColor(c)} />
              ))}
            </div>
          </div>
          <button type="submit" className="add-btn" disabled={!msg.trim()}>Add message</button>
        </form>
        <ul className="wish-list">
          {wishes.map((w) => (
            <li key={w.id} className={`w-${w.color} ${w.hidden ? "is-hidden" : ""}`}>
              <div>
                <strong>{w.from || "Anonymous"}{w.hidden && <em className="hidden-badge">Hidden</em>}</strong>
                <span>{w.text}</span>
                {REACTIONS.some((r) => (w.reactions[r.kind] ?? 0) > 0) && (
                  <small className="wish-counts">
                    {REACTIONS.filter((r) => (w.reactions[r.kind] ?? 0) > 0).map((r) => `${r.emoji} ${w.reactions[r.kind]}`).join("  ")}
                  </small>
                )}
              </div>
              <div className="wish-actions">
                <button
                  className="wish-toggle"
                  onClick={() => setWishHidden(w.id, !w.hidden)}
                  title={w.hidden ? "Show on the slideshow again" : "Hide from the slideshow"}
                >{w.hidden ? "Show" : "Hide"}</button>
                <button className="del" onClick={() => confirm("Delete this message for good?") && removeWish(w.id)} aria-label="Delete message">×</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="ed-section quiet">
        <p className="hint">Shortcuts: <kbd>F</kbd> fullscreen · <kbd>E</kbd> customize · <kbd>←</kbd><kbd>→</kbd> previous / next · <kbd>Space</kbd> pause slideshow</p>
        <p className="hint">Signed in as {session?.user.email} · <a href="/">Your birthday pages</a></p>
        <p className="hint version">Version {process.env.NEXT_PUBLIC_APP_VERSION}</p>
        <button className="reset" onClick={() => supabase().auth.signOut()}>Sign out</button>
      </section>
    </>
  );
}

/** AC1–AC4 controls: when the page reveals, its time zone, status, and a preview for admins. */
function CountdownSettings() {
  const { birthday, updateBirthday, truePhase, previewReveal, setPreviewReveal, revealAt, closesAt, serverNow, wishCount } = useBirthday();
  if (!birthday) return null;
  const now = serverNow();
  const left = splitDuration((truePhase === "countdown" ? revealAt : closesAt) - now);
  const inText = left.days > 0 ? `${left.days} day${left.days === 1 ? "" : "s"}` : `${left.hours} h ${left.minutes} min`;
  const status =
    truePhase === "countdown" ? { cls: "st-countdown", label: "Collecting wishes", detail: `opens in ${inText}`, note: "Guests see the countdown, not the wishes" }
    : truePhase === "celebration" ? { cls: "st-celebration", label: "Celebrating", detail: `wishes close in ${inText}`, note: "Everything is open: wishes, slideshow, reactions" }
    : { cls: "st-memories", label: "Memories", detail: "wishes closed", note: "Guests can view and react; you can still add, hide or delete" };

  return (
    <section className="ed-section">
      <h3><span>02</span> Countdown &amp; reveal</h3>
      <label>Celebration day
        <input type="date" value={birthday.celebrateOn}
          onChange={(e) => e.target.value && updateBirthday({ celebrateOn: e.target.value })} />
        <small>
          Set from the date of birth (next birthday). Change it to celebrate on a party day instead.
          Wishes open {shortDate(birthday.celebrateOn)} 00:00 and close {shortDate(addDays(birthday.celebrateOn, 2))} 00:00.
        </small>
      </label>
      <p className="tz-note">
        <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
        <span>Times follow <strong>{birthday.timezone}</strong>, the time zone of the admin who created this page.</span>
      </p>
      <div className={`status-box ${status.cls}`}>
        <span>
          <strong>{status.label}</strong> · {status.detail}
          <br /><small>{status.note}{truePhase === "countdown" ? ` · ${wishCount} sealed` : ""}</small>
        </span>
        {truePhase === "countdown" && (
          <button type="button" className={`preview-btn ${previewReveal ? "on" : ""}`} onClick={() => setPreviewReveal(!previewReveal)}>
            {previewReveal ? "Back to countdown" : "Preview the reveal"}
          </button>
        )}
      </div>
      {previewReveal && truePhase === "countdown" && (
        <p className="hint">You&apos;re previewing what guests will see on {longDate(birthday.celebrateOn)}. Guests still see the countdown.</p>
      )}
    </section>
  );
}
