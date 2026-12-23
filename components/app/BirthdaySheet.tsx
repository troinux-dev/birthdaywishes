"use client";

import { useState } from "react";
import Sheet from "@/components/owner/Sheet";
import { Chips, DAY_OPTIONS } from "./Chips";
import { MONTH_NAMES } from "./NewEventForm";
import { savedChanged } from "./saved";
import { supabase } from "@/lib/supabase";
import { DEFAULT_DAYS, downloadIcs, fullName, icsFor, nextDate, daysUntilDate, whenText, type Saved } from "@/lib/reminders";
import { siteOrigin } from "@/lib/site";

/** Add or edit a saved birthday, with its reminder schedule (board 10). */
export default function BirthdaySheet({ saved, defaults = DEFAULT_DAYS, onClose, onSaved }: {
  saved?: Saved | null; defaults?: number[]; onClose: () => void; onSaved?: (s: Saved) => void;
}) {
  const [first, setFirst] = useState(saved?.first_name ?? "");
  const [last, setLast] = useState(saved?.last_name ?? "");
  const [relation, setRelation] = useState(saved?.relation ?? "");
  const [day, setDay] = useState(saved ? String(saved.birth_day) : "");
  const [month, setMonth] = useState(saved ? String(saved.birth_month) : "");
  const [year, setYear] = useState(saved?.birth_year ? String(saved.birth_year) : "");
  const [useDefault, setUseDefault] = useState(!saved || saved.remind_days === null);
  const [days, setDays] = useState<number[]>(saved?.remind_days ?? defaults);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const d = Number(day), m = Number(month);
  const validDate = !!d && !!m && d <= new Date(2024, m, 0).getDate();
  const yearOk = !year || (/^\d{4}$/.test(year) && Number(year) >= 1900 && Number(year) <= new Date().getFullYear());
  const ready = !!first.trim() && validDate && yearOk;
  const left = validDate ? daysUntilDate(nextDate(m, d)) : null;

  const save = async () => {
    if (!ready) return;
    setBusy(true); setErr(null);
    const row = {
      first_name: first.trim(), last_name: last.trim(), relation: relation.trim(), birth_month: m, birth_day: d,
      birth_year: year ? Number(year) : null, remind_days: useDefault ? null : [...days].sort((a, b) => b - a),
    };
    const sb = supabase();
    const q = saved ? sb.from("saved_birthdays").update({ ...row, updated_at: new Date().toISOString() }).eq("id", saved.id).select().single()
      : sb.from("saved_birthdays").insert(row).select().single();
    const { data, error } = await q;
    setBusy(false);
    if (error) { setErr(error.code === "23505" ? `${row.first_name}’s birthday on that day is already saved.` : error.message); return; }
    savedChanged();
    onSaved?.(data as Saved);
    onClose();
  };
  const remove = async () => {
    if (!saved || !confirm(`Remove ${fullName(saved)}’s birthday and its reminders?`)) return;
    setBusy(true);
    const { error } = await supabase().from("saved_birthdays").delete().eq("id", saved.id);
    setBusy(false);
    if (error) setErr(error.message); else { savedChanged(); onClose(); }
  };

  return (
    <Sheet title={saved ? `${saved.first_name}’s birthday` : "Add a birthday"} sub="Friends and family. Wish Well reminds you before the day, so you can make a page or leave a wish." onClose={onClose}
      foot={<>
        <button type="button" className="ps-go" disabled={!ready || busy} onClick={save}>{busy ? "Saving…" : saved ? "Save" : "Save birthday"}</button>
        {saved && <button type="button" className="ps-danger" disabled={busy} onClick={remove}>Remove this birthday</button>}
      </>}>
      <div className="ne-row">
        <label className="fld">Name<input maxLength={60} value={first} onChange={(e) => setFirst(e.target.value)} autoFocus={!saved} /></label>
        <label className="fld">Surname · optional<input maxLength={60} value={last} onChange={(e) => setLast(e.target.value)} /></label>
      </div>
      <div className="ne-row ne-date">
        <label className="fld">Birthday
          <span className="ne-dm">
            <select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Day"><option value="">Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
            <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month"><option value="">Month</option>{MONTH_NAMES.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select>
          </span>
        </label>
        <label className="fld ne-year">Born · optional<input inputMode="numeric" maxLength={4} placeholder="1960" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} /></label>
      </div>
      {day && month && !validDate && <p className="errors">That day doesn’t exist in {MONTH_NAMES[m - 1]}.</p>}
      {!yearOk && <p className="errors">Check the year.</p>}
      <label className="fld">Who are they? · optional<input maxLength={40} placeholder="Mom, best friend, colleague…" value={relation} onChange={(e) => setRelation(e.target.value)} /></label>
      <div className="fld">
        <span className="fld-split">Remind me before <small>{left !== null ? `Next birthday ${whenText(left)}` : ""}</small></span>
        <label className="check-row"><input type="checkbox" checked={useDefault} onChange={(e) => setUseDefault(e.target.checked)} /> Use my account default ({defaults.length ? defaults.map((x) => x === 0 ? "on the day" : `${x}`).join(" · ") + (defaults.some((x) => x > 0) ? " days" : "") : "off"})</label>
        {!useDefault && <Chips label="Reminder days" options={DAY_OPTIONS} value={days} onChange={setDays} />}
        {!useDefault && days.length === 0 && <small className="fld-help">No reminders for this birthday. It still shows in your Calendar.</small>}
      </div>
      {saved && (
        <button type="button" className="ghost-sm wide" onClick={() => downloadIcs(icsFor([saved], defaults, siteOrigin()), `${saved.first_name.toLowerCase()}-birthday.ics`)}>
          Add to my phone calendar (.ics)
        </button>
      )}
      {err && <p className="errors">{err}</p>}
    </Sheet>
  );
}
