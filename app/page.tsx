"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AccountChip, NewPasswordForm, SignInForm, useAuth } from "@/components/AuthProvider";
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
import { BRAND } from "@/lib/brand";
import LogoMark from "@/components/LogoMark";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** What the link will look like: this year's celebration date + first name + a code the server adds. */
function slugPreview(date: string, first: string) {
  if (!date) return "";
  const d = nextBirthdayIso(date).replaceAll("-", "");
  const n = first.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30);
  return n ? `${d}-${n}-` : "";
}

export default function Home() {
  const { session, isAdmin, authReady, recovery } = useAuth();
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    // Back from the verification link: say so once, then tidy the address bar.
    const q = new URLSearchParams(window.location.search);
    if (q.has("welcome")) { setWelcome(true); window.history.replaceState(null, "", window.location.pathname); }
  }, []);

  const branded = isConfigured && authReady && (!session || recovery);
  if (branded) {
    return (
      <main className="auth-brand">
        <div className="ab-glow" aria-hidden />
        <div className="ab-scroll">
          <div className="ab-grid">
            <section className="ab-intro">
              <p className="ab-logo"><LogoMark size={56} animate /><span>{BRAND.name}</span></p>
              <h1>Make someone’s <span>whole day.</span></h1>
              <p className="ab-sub">Birthday pages that friends and family fill with wishes, photos and videos. Wishes stay sealed until the big day.</p>
              <ul className="ab-points">
                <li><i className="c-purple" />Sealed wishes, revealed on the day</li>
                <li><i className="c-gold" />A countdown, then a 48-hour celebration</li>
                <li><i className="c-blue" />Guests join with a link, no account needed</li>
              </ul>
            </section>
            <section className="ab-card">
              {recovery && session ? (
                <><h2>Choose a new password</h2><NewPasswordForm /></>
              ) : (
                <SignInForm heading verified={welcome} initial={welcome ? "signin" : "create"} />
              )}
            </section>
          </div>
          <footer className="site-foot">
            <span>© {new Date().getFullYear()} {BRAND.name}</span>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </footer>
        </div>
      </main>
    );
  }

  return (
    <main className="stage home">
      <Backdrop />
      <Bunting compact />
      {session && <AccountChip />}
      <div className="home-scroll">
        {!isConfigured ? (
          <div className="panel"><p className="hint">Supabase isn’t configured. Set the env vars and rebuild.</p></div>
        ) : !authReady || !session ? null : (
          <Dashboard userId={session.user.id} isAdmin={isAdmin} welcome={welcome}
            name={(session.user.user_metadata?.full_name as string | undefined)?.split(" ")[0] ?? ""} />
        )}
        <footer className="site-foot">
          <span>© {new Date().getFullYear()} {BRAND.name}</span>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </footer>
      </div>
    </main>
  );
}

function Dashboard({ userId, isAdmin, welcome, name }: { userId: string; isAdmin: boolean; welcome: boolean; name: string }) {
  const [list, setList] = useState<Birthday[] | null>(null);
  const [scope, setScope] = useState<"mine" | "all">("all");
  const [owners, setOwners] = useState<Record<string, string>>({});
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
    if (isAdmin) {
      const { data: o } = await supabase().rpc("birthday_owners");
      setOwners(Object.fromEntries((o ?? []).map((r: { birthday_id: string; email: string | null }) => [r.birthday_id, r.email ?? ""])));
    }
  }, [isAdmin]);
  const shown = list && (isAdmin && scope === "all" ? list : list.filter((b) => b.ownerId === userId));
  useEffect(() => { load(); }, [load]);

  const preview = slugPreview(date, first);
  const [tz, setTz] = useState("");
  useEffect(() => { setTz(browserTimeZone()); }, []);

  return (
    <div className="dash">
      {welcome && (
        <p className="welcome-banner" role="status">
          <svg viewBox="0 0 24 24" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>
          <span><strong>Email verified. Welcome{name ? `, ${name}` : ""}!</strong> Let’s make your first birthday page.</span>
        </p>
      )}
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
          if (isAdmin) setOwners((o) => ({ ...o, [data.id]: "" }));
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
            {preview ? <>Link: <code>{shareUrl(preview).replace(/^https?:\/\//, "")}<span className="slug-code">k7q2z9</span></code> <small>(a unique code is added)</small></> : "The link is made from this year’s birthday date, the first name and a unique code."}
          </span>
          <button className="add-btn" disabled={busy || !first.trim() || !date || !theme}>{busy ? "Creating…" : theme ? "Create page" : "Choose a theme to create"}</button>
        </div>
        {err && <p className="errors">{err}</p>}
      </form>

      <section className="panel">
        <div className="pages-head">
          <h2>{isAdmin ? "Birthday pages" : "Your birthday pages"} <em>{shown?.length ?? ""}</em><small className="sort-note">Celebrating, then upcoming</small></h2>
          {isAdmin && (
            <div className="scope-toggle" role="group" aria-label="Show">
              <button type="button" aria-pressed={scope === "mine"} onClick={() => setScope("mine")}>My pages</button>
              <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>All pages · Admin</button>
            </div>
          )}
        </div>
        {isAdmin && scope === "all" && <p className="hint">As an admin you can open and edit any page. Each page shows its owner.</p>}
        {shown === null ? <p className="hint">Loading…</p> : shown.length === 0 ? (
          <p className="hint">No birthday pages yet. Pages you make appear here. Only you{isAdmin ? "" : " (and site admins)"} can change them; anyone with the link can leave a wish.</p>
        ) : (
          <ul className="bday-list">
            {[...shown]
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
                    {isAdmin && scope === "all" && (
                      <small className="owner">Owner: <b className={b.ownerId === userId ? "you" : ""}>{b.ownerId === userId ? "You" : owners[b.id] || "No owner"}</b></small>
                    )}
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

    </div>
  );
}
