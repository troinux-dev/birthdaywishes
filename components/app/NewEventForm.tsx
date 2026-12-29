"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import ThemePicker from "@/components/ThemePicker";
import { fireConfetti } from "@/components/Confetti";
import { supabase } from "@/lib/supabase";
import { ageOn, birthdayFromRow } from "@/lib/types";
import { browserTimeZone, longDate, nextBirthdayIso, phaseAt, zonedMidnight } from "@/lib/time";
import { shareUrl } from "@/lib/links";
import { useSaved, savedChanged } from "./saved";
import { readDraft, saveDraft, type Draft } from "@/lib/draft";
import { fullName } from "@/lib/reminders";
import { Icon } from "./icons";

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");

/** yyyy-mm-dd when the day, month and year make a real date in the past, else "". */
export function birthIso(day: string, month: string, year: string): string {
  const d = Number(day), m = Number(month), y = Number(year);
  if (!d || !m || !/^\d{4}$/.test(year)) return "";
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCDate() !== d || dt.getUTCMonth() !== m - 1) return "";
  if (dt.getTime() > Date.now()) return "";
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Link preview: this year's celebration date + first name + a code the server adds. */
function slugPreview(date: string, first: string) {
  if (!date) return "";
  const d = nextBirthdayIso(date).replaceAll("-", "");
  const n = first.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30);
  return n ? `${d}-${n}-` : "";
}

/** New event: who, when, theme. Then you land on the new page with Customize open (v0.17.0, board 14). */
export default function NewEventForm({ onCreated, draft = false, onDraft }: {
  onCreated?: (slug: string) => void;
  /** Signed out: build the event as a 1-hour draft in this browser, then sign up to save it. */
  draft?: boolean;
  onDraft?: (d: Draft) => void;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [theme, setTheme] = useState("");
  const [themeOptions, setThemeOptions] = useState<{ teamA?: string; teamB?: string }>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [dup, setDup] = useState<{ slug: string; name: string; when: string } | null>(null);
  const saved = useSaved();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  // From a reminder or the Calendar: "Create page" arrives already filled in.
  // A draft from before signing up fills it too.
  useEffect(() => {
    const saved = draft ? readDraft() : null;
    if (saved) {
      setFirst(saved.first); setLast(saved.last); setYear(saved.date.slice(0, 4)); setMonth(String(Number(saved.date.slice(5, 7)))); setDay(String(Number(saved.date.slice(8, 10))));
      setTheme(saved.theme); setThemeOptions(saved.themeOptions ?? {});
      return;
    }
    const f = params.get("first"), l = params.get("last"), d = params.get("date");
    if (f) setFirst(f.slice(0, 60));
    if (l) setLast(l.slice(0, 60));
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) { setYear(d.slice(0, 4)); setMonth(String(Number(d.slice(5, 7)))); setDay(String(Number(d.slice(8, 10)))); }
    else if (d && /^\d{2}-\d{2}$/.test(d)) { setMonth(String(Number(d.slice(0, 2)))); setDay(String(Number(d.slice(3, 5)))); }
  }, [params, draft]);

  const date = birthIso(day, month, year);
  const ready = !!first.trim() && !!date;
  const preview = slugPreview(date, first);
  const yearBad = year.length === 4 && !date && !!day && !!month;
  const days = useMemo(() => Array.from({ length: 31 }, (_, i) => i + 1), []);
  const query = q.trim().toLowerCase();
  const matches = query ? (saved ?? []).filter((x) => fullName(x).toLowerCase().includes(query)).slice(0, 5) : [];
  const known = (saved ?? []).find((x) => x.first_name.toLowerCase() === first.trim().toLowerCase() && x.birth_day === Number(day) && x.birth_month === Number(month));

  const create = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ready || !theme) return;
    if (draft) {
      onDraft?.(saveDraft({ first: first.trim(), last: last.trim(), date, theme, themeOptions: theme === "sports-bar" ? themeOptions : {} }));
      return;
    }
    setBusy(true); setErr(null); setDup(null);
    // Never make a second live page for the same person and birthday by mistake (from Calendar, Alerts or by hand).
    const { data: u } = await supabase().auth.getUser();
    const mmdd = date.slice(5);
    const { data: mine } = await supabase().from("birthdays").select("*").eq("owner_id", u.user?.id ?? "").ilike("first_name", first.trim().replace(/[%_\\]/g, (c) => `\\${c}`));
    const live = (mine ?? []).map(birthdayFromRow).find((b) => b.celebrateOn.slice(5) === mmdd && phaseAt(Date.now(), zonedMidnight(b.celebrateOn, b.timezone)) !== "memories");
    if (live) {
      setBusy(false);
      setDup({ slug: live.slug, name: live.firstName, when: new Date(`${live.celebrateOn}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "long" }) });
      return;
    }
    const { data, error } = await supabase().from("birthdays")
      .insert({ first_name: first.trim(), last_name: last.trim(), birth_date: date, theme, theme_options: theme === "sports-bar" ? themeOptions : {}, timezone: browserTimeZone() })
      .select().single();
    if (error) { setBusy(false); setErr(error.message.startsWith("PLAN_LIMIT") ? "LIMIT" : error.message); return; }
    const r = (e.target as HTMLElement).getBoundingClientRect();
    fireConfetti(r.left + r.width / 2, r.top + 40, 80);
    try { sessionStorage.setItem("ww:sent-new", "1"); } catch { /* private mode */ }
    // A new birthday is saved to the Calendar for next time (reminders follow the account default).
    if (!known) {
      await supabase().from("saved_birthdays").insert({ first_name: first.trim(), last_name: last.trim(), birth_month: Number(month), birth_day: Number(day), birth_year: Number(year) });
      savedChanged();
    }
    window.dispatchEvent(new CustomEvent("ww:created", { detail: { first: first.trim(), last: last.trim(), date } }));
    if (onCreated) onCreated(data.slug);
    else router.push(`/b/${data.slug}?created=1`);
  };

  return (
    <form className="ne" onSubmit={create}>
      {!draft && !!saved?.length && (
        <div className="ne-search">
          <label className="home-search ne-find"><Icon name="search" size={16} />
            <input type="search" placeholder="Search saved birthdays by name" value={q} onChange={(e) => { setQ(e.target.value); setPicked(null); }} aria-label="Search saved birthdays by name" />
          </label>
          {matches.length > 0 && !picked && (
            <ul className="ne-matches" role="listbox" aria-label="Saved birthdays">
              {matches.map((x) => (
                <li key={x.id}><button type="button" role="option" aria-selected={false} onClick={() => {
                  setFirst(x.first_name); setLast(x.last_name); setDay(String(x.birth_day)); setMonth(String(x.birth_month)); setYear(x.birth_year ? String(x.birth_year) : "");
                  setPicked(x.id); setQ(fullName(x));
                }}><b>{fullName(x)}</b><small>{x.birth_day} {MONTH_NAMES[x.birth_month - 1]}{x.relation ? ` · ${x.relation}` : ""}</small></button></li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="ne-row">
        <label className="fld">1 · Name<input required maxLength={60} value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="off" /></label>
        <label className="fld">Surname<input maxLength={60} value={last} onChange={(e) => setLast(e.target.value)} autoComplete="off" /></label>
      </div>
      <div className="ne-row ne-date">
        <label className="fld">2 · Birthday
          <span className="ne-dm">
            <select required value={day} onChange={(e) => setDay(e.target.value)} aria-label="Day">
              <option value="">Day</option>{days.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select required value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
              <option value="">Month</option>{MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </span>
        </label>
        <label className="fld ne-year">Born · required
          <input required inputMode="numeric" pattern="\d{4}" maxLength={4} placeholder="1996" value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} />
        </label>
      </div>
      {yearBad && <p className="errors">That date doesn’t exist or is in the future. Check the day, month and year.</p>}
      {date && !known && !draft && <p className="ne-note">New birthday: saved to your Calendar for next time.</p>}
      {date && <p className="ne-note">Turning <b>{ageOn(date, nextBirthdayIso(date))}</b> on {longDate(nextBirthdayIso(date))}. The countdown runs until then.</p>}

      <span className="fld-label">3 · Pick a theme <small>(tap to preview)</small></span>
      <ThemePicker
        mode="create"
        value={theme}
        options={themeOptions}
        autoOpen={ready && !theme}
        details={{
          firstName: first.trim() || "Amara", lastName: last.trim(), tagline: "Here’s to {age} years of being amazing!",
          age: date ? ageOn(date, nextBirthdayIso(date)) : 31, dateLabel: date ? longDate(nextBirthdayIso(date)) : "Friday 25 December",
        }}
        onApply={(id, opts) => { setTheme(id); setThemeOptions(opts); }}
      />
      {preview && !draft && <p className="ne-link">Link: <code>{shareUrl(preview).replace(/^https?:\/\//, "")}<span className="slug-code">k7q2z9</span></code></p>}
      {dup && (
        <p className="ne-dup" role="alert">
          <b>{dup.name} already has a page for {dup.when}</b>, and it’s still live. We didn’t make another one.{" "}
          <a href={`/b/${dup.slug}`}>Open {dup.name}’s page</a>
        </p>
      )}
      {err === "LIMIT" ? <p className="errors ne-limit">You&apos;ve used the new pages on your plan. Pro gives you 10, Pro Plus unlimited. <a href="/account#plans">See plans</a></p> : err && <p className="errors">{err}</p>}
      <button className="ne-go" disabled={busy || !ready || !theme}>{busy ? "Creating…" : !ready ? "Add a name and birthday" : !theme ? "Pick a theme to create" : draft ? "Save & create my account →" : "Create event →"}</button>
    </form>
  );
}
