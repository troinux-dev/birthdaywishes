"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "./icons";
import { Chips, DAY_OPTIONS } from "./Chips";
import { activePageFor, createHref } from "./CalendarExtras";
import BirthdaySheet from "./BirthdaySheet";
import Sheet from "@/components/owner/Sheet";
import { usePrefs, useSaved } from "./saved";
import type { PageRow } from "./data";
import { supabase } from "@/lib/supabase";
import { daysUntilDate, dueStep, fullName, nextDate, scheduleLabel, whenText, type Saved, type WishAlerts } from "@/lib/reminders";

export type AlertItem = {
  id: string;
  tone: "info" | "warn" | "good";
  icon: string;
  title: string;
  body: string;
  at: number;
  href?: string;
  cta?: string;
  notice?: string;
  /** A transfer the old owner can still undo (shown on its notice). */
  undo?: { id: string; name: string; to: string; left: string };
  action?: React.ReactNode;
};

/** Reminder ids for saved birthdays that are due now (one per reminder step, per year). */
export function savedAlertIds(saved: Saved[], defaults: number[]): string[] {
  return saved.flatMap((s) => {
    const next = nextDate(s.birth_month, s.birth_day);
    const step = dueStep(daysUntilDate(next), s.remind_days ?? defaults);
    return step === null ? [] : [`saved:${s.id}:${step}:${next.getFullYear()}`];
  });
}

/**
 * Saved birthdays whose reminder is due: "Mom's birthday is in 14 days" with Create page.
 * Skipped when that birthday already has a live page: the page's own alerts cover it, and nobody makes it twice.
 */
export function useSavedAlerts(pages: PageRow[] | null = null): AlertItem[] {
  const saved = useSaved();
  const { prefs } = usePrefs();
  return useMemo(() => (saved ?? []).flatMap((s): AlertItem[] => {
    const next = nextDate(s.birth_month, s.birth_day);
    const left = daysUntilDate(next);
    const step = dueStep(left, s.remind_days ?? prefs.remind_days);
    if (step === null || activePageFor(s, pages ?? [])) return [];
    return [{
      id: `saved:${s.id}:${step}:${next.getFullYear()}`, tone: left === 0 ? "good" : "info", icon: left === 0 ? "party" : "bell",
      title: left === 0 ? `It’s ${s.first_name}’s birthday today!` : `${fullName(s)}’s birthday is ${whenText(left)}`,
      body: `${s.relation ? `${s.relation} · ` : ""}${next.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}. Make a Wish Well page and invite people to leave wishes.`,
      at: next.getTime(), href: createHref(s), cta: "Create page",
    }];
  }), [saved, prefs.remind_days, pages]);
}

/** Alerts › Schedules (board 16): the account default (set in Account) and a schedule per page or saved birthday. */
export function Schedules({ pages }: { pages: PageRow[] }) {
  const saved = useSaved();
  const { prefs } = usePrefs();
  const [pagePrefs, setPagePrefs] = useState<Record<string, { remind_days: number[] | null; wishes: WishAlerts | null }>>({});
  const [editPage, setEditPage] = useState<PageRow | null>(null);
  const [editSaved, setEditSaved] = useState<Saved | null>(null);
  const load = async () => {
    const { data } = await supabase().from("page_alert_prefs").select("birthday_id,remind_days,wishes");
    setPagePrefs(Object.fromEntries((data ?? []).map((r) => [r.birthday_id, r])));
  };
  useEffect(() => { load(); }, []);
  const live = pages.filter((p) => Date.now() < Date.parse(`${p.celebrateOn}T00:00:00`) + 3 * 86400_000);
  const wishLabel = (w: WishAlerts | null | undefined) => (w === "instant" ? "Wishes: as they come" : w === "off" ? "Wishes: off" : w === "daily" ? "Wishes: daily summary" : "");

  return (
    <div className="sch">
      <Link href="/account?notifications=1" className="sch-default">
        <span className="al-ico"><Icon name="bell" size={18} stroke={2} /></span>
        <span className="al-txt"><b>Account default: {scheduleLabel(prefs.remind_days)}</b><span>{wishLabel(prefs.wishes)} · {prefs.channels.map((c) => ({ app: "In Wish Well", email: "Email", calendar: "Phone calendar" }[c])).join(" + ")}</span></span>
        <em>Account ›</em>
      </Link>
      <p className="sch-help">Set the default in Account › Notifications. Change it here for one page or saved birthday.</p>
      <p className="cal-sec">Your pages · {live.length}</p>
      {live.length === 0 && <p className="hint">No live pages.</p>}
      <ul className="sch-list">
        {live.map((p) => {
          const pp = pagePrefs[p.id];
          const custom = pp && (pp.remind_days || pp.wishes);
          return (
            <li key={p.id}><button type="button" onClick={() => setEditPage(p)}>
              <span className="al-txt"><b>{p.firstName} · {new Date(`${p.celebrateOn}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</b><span>Your page</span></span>
              <em className={custom ? "custom" : ""}>{custom ? [pp.remind_days ? scheduleLabel(pp.remind_days) : "", wishLabel(pp.wishes)].filter(Boolean).join(" · ") : "Account default"}</em>
              <Icon name="chevron" size={14} />
            </button></li>
          );
        })}
      </ul>
      <p className="cal-sec">Saved birthdays · {saved?.length ?? 0}</p>
      {saved && saved.length === 0 && <p className="hint">None yet. <Link href="/calendar?add=1">Add a birthday</Link></p>}
      <ul className="sch-list">
        {(saved ?? []).map((s) => (
          <li key={s.id}><button type="button" onClick={() => setEditSaved(s)}>
            <span className="al-txt"><b>{fullName(s)}</b><span>{s.relation || "Saved birthday"}</span></span>
            <em className={s.remind_days ? "custom" : ""}>{scheduleLabel(s.remind_days)}</em>
            <Icon name="chevron" size={14} />
          </button></li>
        ))}
      </ul>
      {editPage && <PageScheduleSheet page={editPage} current={pagePrefs[editPage.id]} defaults={prefs.remind_days} onClose={() => { setEditPage(null); load(); }} />}
      {editSaved && <BirthdaySheet saved={editSaved} defaults={prefs.remind_days} onClose={() => setEditSaved(null)} />}
    </div>
  );
}

function PageScheduleSheet({ page, current, defaults, onClose }: {
  page: PageRow; current?: { remind_days: number[] | null; wishes: WishAlerts | null }; defaults: number[]; onClose: () => void;
}) {
  const [useDefault, setUseDefault] = useState(!current?.remind_days);
  const [days, setDays] = useState<number[]>(current?.remind_days ?? defaults);
  const [wishes, setWishes] = useState<WishAlerts | "default">(current?.wishes ?? "default");
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    const row = { birthday_id: page.id, remind_days: useDefault ? null : days, wishes: wishes === "default" ? null : wishes, updated_at: new Date().toISOString() };
    const { error } = await supabase().from("page_alert_prefs").upsert(row, { onConflict: "birthday_id" });
    if (error) setErr(error.message); else onClose();
  };
  return (
    <Sheet title={`${page.firstName}’s page`} sub="Reminders before the page opens (to invite more people) and how you hear about new wishes." onClose={onClose}
      foot={<button type="button" className="ps-go" onClick={save}>Save</button>}>
      <div className="fld">
        <span>Remind me before it opens</span>
        <label className="check-row"><input type="checkbox" checked={useDefault} onChange={(e) => setUseDefault(e.target.checked)} /> Use my account default ({scheduleLabel(defaults)})</label>
        {!useDefault && <Chips label="Reminder days" options={DAY_OPTIONS} value={days} onChange={setDays} />}
      </div>
      <div className="fld">
        <span>New wishes on this page</span>
        <Chips label="New wishes" single options={[{ v: "default", label: "Account default" }, { v: "instant", label: "As they come" }, { v: "daily", label: "Daily summary" }, { v: "off", label: "Off" }]}
          value={[wishes]} onChange={(v) => setWishes(v[0] as WishAlerts | "default")} />
      </div>
      {err && <p className="errors">{err}</p>}
    </Sheet>
  );
}
