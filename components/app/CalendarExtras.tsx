"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { pageStatus, type PageRow } from "./data";
import BirthdaySheet from "./BirthdaySheet";
import { Icon } from "./icons";
import { usePrefs, useSaved } from "./saved";
import { DEFAULT_DAYS, downloadIcs, dueStep, daysUntilDate, fullName, icsFor, mmdd, nextDate, scheduleLabel, type Saved } from "@/lib/reminders";
import { siteOrigin } from "@/lib/site";

export type CalEntry = {
  kind: "page" | "saved";
  key: string;
  mmdd: string;
  title: string;
  sub: string;
  note?: string;
  page?: PageRow;
  action?: React.ReactNode;
};

/** One place to open the add/edit sheet from anywhere on the Calendar. */
const open = (s: Saved | null) => window.dispatchEvent(new CustomEvent("ww:edit-saved", { detail: s }));

/** "Create page" pre-fills New event with the saved person. */
export const createHref = (s: Saved) => {
  const year = s.birth_year ?? 2000;
  return `/new?first=${encodeURIComponent(s.first_name)}&last=${encodeURIComponent(s.last_name)}&date=${s.birth_year ? `${year}-${mmdd(s)}` : mmdd(s)}`;
};

/**
 * The page for this person's upcoming birthday that is still live (counting down or celebrating), if any.
 * Pages in Memories don't count, so next year's birthday can get a new page.
 */
export function activePageFor(s: Pick<Saved, "first_name" | "birth_month" | "birth_day">, pages: PageRow[], now = Date.now()): PageRow | undefined {
  const md = `${String(s.birth_month).padStart(2, "0")}-${String(s.birth_day).padStart(2, "0")}`;
  return pages.find((p) => p.firstName.trim().toLowerCase() === s.first_name.trim().toLowerCase()
    && p.celebrateOn.slice(5) === md && pageStatus(p, now).phase !== "memories");
}

export function useCalendarSaved(pages: PageRow[] = []): CalEntry[] {
  const saved = useSaved();
  const { prefs } = usePrefs();
  return useMemo(() => (saved ?? []).map((s) => {
    const days = s.remind_days ?? prefs.remind_days;
    const left = daysUntilDate(nextDate(s.birth_month, s.birth_day));
    const step = dueStep(left, days);
    const live = activePageFor(s, pages);
    return {
      kind: "saved" as const, key: s.id, mmdd: mmdd(s), title: fullName(s), sub: s.relation || "saved birthday",
      note: `${scheduleLabel(s.remind_days, `${scheduleLabel(prefs.remind_days)} (default)`)}${step !== null ? " · reminder due" : ""}`,
      action: (
        <span className="cal-acts">
          {!live && <Link className="cal-btn" href={createHref(s)}>Create page</Link>}
          <button type="button" className="cal-more" aria-label={`Edit ${s.first_name}’s birthday`} onClick={() => open(s)}><Icon name="pen" size={16} /></button>
        </span>
      ),
    };
  }), [saved, prefs.remind_days, pages]);
}

export function CalendarAside() {
  return <button type="button" className="cal-add" onClick={() => open(null)}><Icon name="plus" size={18} stroke={2.4} />Add a birthday</button>;
}

/** The add/edit sheet, the phone-calendar export and the empty-state nudge. */
export function CalendarExtras() {
  const saved = useSaved();
  const { prefs } = usePrefs();
  const [editing, setEditing] = useState<Saved | null | undefined>(undefined);
  useEffect(() => {
    const h = (e: Event) => setEditing((e as CustomEvent<Saved | null>).detail);
    window.addEventListener("ww:edit-saved", h);
    // ?add=1 (from Home or the after-create steps) opens the sheet straight away
    if (new URLSearchParams(window.location.search).get("add")) setEditing(null);
    return () => window.removeEventListener("ww:edit-saved", h);
  }, []);
  return (
    <>
      {saved && saved.length === 0 && (
        <div className="cal-nudge">
          <Icon name="bell" size={18} />
          <span><b>Never miss a birthday.</b> Add friends’ and family birthdays and Wish Well reminds you {scheduleLabel(prefs.remind_days)} before.</span>
          <button type="button" className="cal-btn" onClick={() => setEditing(null)}>Add</button>
        </div>
      )}
      {saved && saved.length > 0 && (
        <button type="button" className="cal-ics" onClick={() => downloadIcs(icsFor(saved, prefs.remind_days.length ? prefs.remind_days : DEFAULT_DAYS, siteOrigin()))}>
          <Icon name="download" size={15} />Add all {saved.length} to my phone calendar
        </button>
      )}
      {editing !== undefined && <BirthdaySheet saved={editing} defaults={prefs.remind_days} onClose={() => setEditing(undefined)} />}
    </>
  );
}
