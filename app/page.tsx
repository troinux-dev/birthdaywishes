"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { NewPasswordForm, SignInForm, useAuth } from "@/components/AuthProvider";
import { Backdrop, Bunting } from "@/components/Decor";
import { fireConfetti } from "@/components/Confetti";
import { MEDIA_BUCKET, isConfigured, supabase } from "@/lib/supabase";
import { ageOn, birthdayFromRow, type Birthday } from "@/lib/types";
import { browserTimeZone, CELEBRATION_HOURS, longDate, nextBirthdayIso, phaseAt, shortDate, splitDuration, zonedMidnight, type Phase } from "@/lib/time";

/** Status of a page right now: countdown → celebration (48 h) → memories, in its own time zone. */
function pageStatus(b: Birthday, now = Date.now()): { phase: Phase; revealAt: number; label: string; cls: string } {
  const revealAt = zonedMidnight(b.celebrateOn, b.timezone);
  const phase = phaseAt(now, revealAt);
  const span = (ms: number) => {
    const t = splitDuration(ms);
    return t.days >= 1 ? `${t.days} day${t.days === 1 ? "" : "s"}` : t.hours >= 1 ? `${t.hours} h` : `${t.minutes} min`;
  };
  if (phase === "countdown") return { phase, revealAt, cls: "st-countdown", label: `Collecting · opens in ${span(revealAt - now)}` };
  if (phase === "celebration") return { phase, revealAt, cls: "st-celebration", label: `Celebrating · wishes close in ${span(revealAt + CELEBRATION_HOURS * 3600_000 - now)}` };
  return { phase, revealAt, cls: "st-memories", label: "Memories · wishes closed" };
}
const PHASE_ORDER: Record<Phase, number> = { celebration: 0, countdown: 1, memories: 2 };
import { shareUrl } from "@/lib/links";
import ThemePicker from "@/components/ThemePicker";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function slugPreview(date: string, first: string) {
  const d = date.replaceAll("-", "");
  const n = first.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40);
  return d && n ? d + n : "";
}

export default function Home() {
  const { session, isAdmin, authReady, recovery } = useAuth();

  return (
    <main className="stage home">
      <Backdrop />
      <Bunting compact />
      <div className="home-scroll">
        <header className="home-head">
          <p className="eyebrow"><span>✦</span> Birthday Wishes <span>✦</span></p>
          <h1>Make someone’s<br /><i>whole day.</i></h1>
          {!isAdmin && <p className="home-sub">A fullscreen birthday page with balloons, messages, photos and videos, each with its own link.</p>}
        </header>

        {!isConfigured ? (
          <div className="panel"><p className="hint">Supabase isn’t configured. Set the env vars and rebuild.</p></div>
        ) : !authReady ? null : recovery && session ? (
          <div className="panel narrow"><h2>Choose a new password</h2><NewPasswordForm /></div>
        ) : !session ? (
          <div className="panel narrow"><h2>Admin sign in</h2><SignInForm /></div>
        ) : !isAdmin ? (
          <div className="panel narrow">
            <h2>Not an admin yet</h2>
            <p className="hint">You’re signed in as <strong>{session.user.email}</strong>, but this email isn’t in the <code>admins</code> table in Supabase.</p>
            <button className="reset" onClick={() => supabase().auth.signOut()}>Sign out</button>
          </div>
        ) : (
          <Dashboard email={session.user.email ?? ""} />
        )}
      </div>
    </main>
  );
}

function Dashboard({ email }: { email: string }) {
  const [list, setList] = useState<Birthday[] | null>(null);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [date, setDate] = useState("");
  const [theme, setTheme] = useState(""); // no default: the picker opens once the name and date are in
  const [themeOptions, setThemeOptions] = useState<{ teamA?: string; teamB?: string }>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase().from("birthdays").select("*").order("created_at", { ascending: false });
    if (error) setErr(error.message);
    else setList((data ?? []).map(birthdayFromRow));
  }, []);
  useEffect(() => { load(); }, [load]);

  const preview = slugPreview(date, first);
  const [tz, setTz] = useState("");
  useEffect(() => { setTz(browserTimeZone()); }, []);

  return (
    <div className="dash">
      <form
        className="panel create"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!first.trim() || !date || !theme) return;
          setBusy(true); setErr(null);
          const { data, error } = await supabase()
            .from("birthdays")
            .insert({ first_name: first.trim(), last_name: last.trim(), birth_date: date, theme, theme_options: theme === "sports-bar" ? themeOptions : {}, timezone: browserTimeZone() })
            .select()
            .single();
          setBusy(false);
          if (error) { setErr(error.message); return; }
          const r = (e.target as HTMLElement).getBoundingClientRect();
          fireConfetti(r.left + r.width / 2, r.top + 40, 80);
          setFirst(""); setLast(""); setDate(""); setTheme(""); setThemeOptions({});
          setList((l) => [birthdayFromRow(data), ...(l ?? [])]);
        }}
      >
        <h2>New birthday page</h2>
        <div className="row3">
          <label>First name<input required maxLength={60} value={first} onChange={(e) => setFirst(e.target.value)} /></label>
          <label>Surname<input maxLength={60} value={last} onChange={(e) => setLast(e.target.value)} /></label>
          <label>Date of birth<input required type="date" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        <span className="field-label">Theme</span>
        <ThemePicker
          mode="create"
          value={theme}
          options={themeOptions}
          autoOpen={!!first.trim() && !!date}
          details={{
            firstName: first.trim() || "Amara", lastName: last.trim(), tagline: "Here’s to {age} years of being amazing!",
            age: date ? ageOn(date, nextBirthdayIso(date)) : 31, dateLabel: date ? longDate(nextBirthdayIso(date)) : "Friday 25 December",
          }}
          onApply={(id, opts) => { setTheme(id); setThemeOptions(opts); }}
        />
        <p className="create-hint">
          Until the next birthday the page shows a countdown and collects sealed wishes; on the day it becomes the
          celebration, and 48 hours later the memories.{tz && <> Times follow your time zone, <strong>{tz}</strong>.</>}
        </p>
        <div className="create-foot">
          <span className="slug-preview">
            {preview ? <>Link: <code>{shareUrl(preview).replace(/^https?:\/\//, "")}</code></> : "The link is made from the date of birth + first name."}
          </span>
          <button className="add-btn" disabled={busy || !first.trim() || !date || !theme}>{busy ? "Creating…" : theme ? "Create page" : "Choose a theme to create"}</button>
        </div>
        {err && <p className="errors">{err}</p>}
      </form>

      <section className="panel">
        <h2>Birthday pages <em>{list?.length ?? ""}</em><small className="sort-note">Celebrating, then upcoming</small></h2>
        {list === null ? <p className="hint">Loading…</p> : list.length === 0 ? (
          <p className="hint">No birthdays yet. Create the first one above.</p>
        ) : (
          <ul className="bday-list">
            {[...list]
              .map((b) => ({ b, st: pageStatus(b) }))
              // Celebrating now first, then upcoming countdowns (soonest first), then memories (newest first).
              .sort((x, y) => PHASE_ORDER[x.st.phase] - PHASE_ORDER[y.st.phase]
                || (x.st.phase === "memories" ? y.st.revealAt - x.st.revealAt : x.st.revealAt - y.st.revealAt))
              .map(({ b, st }) => {
              const [, m, d] = b.celebrateOn.split("-").map(Number);
              const age = ageOn(b.birthDate, b.celebrateOn);
              const url = shareUrl(b.slug);
              return (
                <li key={b.id}>
                  <div className={`bday-date ${st.phase === "memories" ? "past" : ""}`}><b>{d}</b><span>{MONTHS[m - 1]}</span></div>
                  <div className="bday-main">
                    <strong>{b.firstName} {b.lastName}<em className={`status-pill ${st.cls}`}>{st.label}</em></strong>
                    <span>{st.phase === "countdown" ? `Turning ${age} on ${shortDate(b.celebrateOn)}` : `Turned ${age} · ${shortDate(b.celebrateOn)}`}</span>
                    <code>{url.replace(/^https?:\/\//, "")}</code>
                  </div>
                  <div className="bday-actions">
                    <button className="ghost-sm" onClick={() => { navigator.clipboard?.writeText(url); setCopied(b.id); setTimeout(() => setCopied(null), 1500); }}>
                      {copied === b.id ? "Copied" : "Copy link"}
                    </button>
                    <Link className="add-btn" href={`/b/${b.slug}`}>Open &amp; edit</Link>
                    <button
                      className="del"
                      aria-label={`Delete ${b.firstName}'s page`}
                      onClick={async () => {
                        if (!confirm(`Delete ${b.firstName}'s page with all its messages, photos and videos?`)) return;
                        const sb = supabase();
                        // Remove uploaded files first (folder = birthday id), then the row (cascades to wishes/media).
                        for (const sub of ["images", "videos"]) {
                          const { data } = await sb.storage.from(MEDIA_BUCKET).list(`${b.id}/${sub}`, { limit: 1000 });
                          if (data?.length) await sb.storage.from(MEDIA_BUCKET).remove(data.map((f) => `${b.id}/${sub}/${f.name}`));
                        }
                        const { error } = await sb.from("birthdays").delete().eq("id", b.id);
                        if (error) alert(error.message); else load();
                      }}
                    >×</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="hint center">Signed in as {email} · <button className="link-btn inline" onClick={() => supabase().auth.signOut()}>Sign out</button></p>
    </div>
  );
}
