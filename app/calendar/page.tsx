"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import AppShell from "@/components/app/AppShell";
import { Icon } from "@/components/app/icons";
import { pageStatus, span, useMyPages } from "@/components/app/data";
import { CalendarAside, CalendarExtras, useCalendarSaved, type CalEntry } from "@/components/app/CalendarExtras";
import { shortDate } from "@/lib/time";
import { useStuck } from "@/components/app/useStuck";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Calendar: your pages, plus friends' and family birthdays you save (board 9). */
export default function CalendarPage() {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  return (
    <AppShell tab="cal" title={<h1>Event <span>calendar</span></h1>} aside={<CalendarAside />}>
      <CalendarBody ym={ym} setYm={setYm} />
    </AppShell>
  );
}

function CalendarBody({ ym, setYm }: { ym: { y: number; m: number }; setYm: (v: { y: number; m: number }) => void }) {
  const { pages } = useMyPages();
  const saved = useCalendarSaved(pages ?? []);
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  const [sel, setSel] = useState<string | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const isNow = ym.y === today.getFullYear() && ym.m === today.getMonth();

  // Everything keyed by MM-DD (birthdays repeat every year).
  const entries = useMemo(() => {
    const out: CalEntry[] = [];
    for (const p of pages ?? []) out.push({ kind: "page", key: p.id, mmdd: p.celebrateOn.slice(5), title: p.firstName, sub: "your page", page: p });
    out.push(...saved);
    return out;
  }, [pages, saved]);
  const byDay = useMemo(() => {
    const m: Record<string, CalEntry[]> = {};
    for (const e of entries) (m[e.mmdd] ??= []).push(e);
    return m;
  }, [entries]);

  const first = new Date(ym.y, ym.m, 1);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const prev = () => setYm(ym.m === 0 ? { y: ym.y - 1, m: 11 } : { y: ym.y, m: ym.m - 1 });
  const next = () => setYm(ym.m === 11 ? { y: ym.y + 1, m: 0 } : { y: ym.y, m: ym.m + 1 });

  // Coming up: the next 60 days, soonest first.
  const coming = useMemo(() => {
    const t0 = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    return entries.map((e) => {
      const [mm, dd] = e.mmdd.split("-").map(Number);
      let d = new Date(today.getFullYear(), mm - 1, dd).getTime();
      if (d < t0) d = new Date(today.getFullYear() + 1, mm - 1, dd).getTime();
      return { e, days: Math.round((d - t0) / 86400_000), iso: new Date(d) };
    }).filter((x) => x.days <= 60).sort((a, b) => a.days - b.days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries]);
  const shown = sel ? coming.filter((x) => x.e.mmdd === sel.slice(5)) : coming;

  // Show / hide the month (board 33, #98):
  //  - it starts open only if the month and the events fit on the screen, so nothing needs scrolling;
  //    otherwise it starts folded to one week;
  //  - it folds as soon as you start scrolling; "Show month" opens it again.
  const topRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(true);
  const chose = useRef(false); // once you tap Show / Hide month, we stop deciding for you
  const openedAt = useRef(0);
  const sheetOf = () => topRef.current?.closest(".app-sheet") as HTMLElement | null;
  useLayoutEffect(() => {
    const sheet = sheetOf();
    if (chose.current || !open || !sheet || pages === null) return;
    if (sheet.scrollHeight > sheet.clientHeight + 2) setOpen(false);
  });
  useEffect(() => {
    const sheet = sheetOf();
    if (!sheet) return;
    const on = () => { if (Math.abs(sheet.scrollTop - openedAt.current) > 12) setOpen(false); };
    sheet.addEventListener("scroll", on, { passive: true });
    return () => sheet.removeEventListener("scroll", on);
  }, []);
  const toggle = () => {
    chose.current = true;
    openedAt.current = sheetOf()?.scrollTop ?? 0;
    setOpen(!open);
  };
  const [stuckRef, stuck] = useStuck<HTMLDivElement>();
  const setTop = (el: HTMLDivElement | null) => { topRef.current = el; stuckRef.current = el; };
  // The week shown when folded: the picked day's, else today's in this month, else the month's first week.
  const focusDay = sel && sel.startsWith(`${ym.y}-${pad(ym.m + 1)}`) ? Number(sel.slice(8)) : isNow ? today.getDate() : 1;
  const focusRow = Math.floor((lead + focusDay - 1) / 7);

  const grid = (week: boolean) => (
      <div className="cal-grid" role="grid" aria-label={`${week ? "This week of " : ""}${MONTHS[ym.m]} ${ym.y}`}
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
        onTouchEnd={(e) => {
          const t0 = touch.current; touch.current = null;
          if (!t0) return;
          const dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
        }}
        onKeyDown={(e) => { if (e.key === "PageDown") next(); if (e.key === "PageUp") prev(); }}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="cal-dow" aria-hidden>{d}</span>)}
        {cells.map((d, i) => {
          if (week && Math.floor(i / 7) !== focusRow) return null;
          if (!d) return <span key={i} />;
          const iso = `${ym.y}-${pad(ym.m + 1)}-${pad(d)}`;
          const list = byDay[iso.slice(5)] ?? [];
          return (
            <button key={i} type="button" role="gridcell"
              className={`cal-day ${iso === todayIso ? "today" : ""} ${list.length ? "has" : ""} ${sel === iso ? "sel" : ""}`}
              aria-label={`${d} ${MONTHS[ym.m]}${list.length ? `: ${list.map((e) => e.title).join(", ")}` : ""}`}
              onClick={() => setSel(sel === iso ? null : iso)}>
              <b>{d}</b>
              <span className="cal-dots">{list.slice(0, 3).map((e) => <i key={e.key} className={e.kind} />)}</span>
            </button>
          );
        })}
      </div>

  );

  return (
    <div className="cal">
      <div ref={setTop} className={`cal-top${open ? " open" : ""}${stuck ? " stuck" : ""}`}>
        <div className="cal-head">
          <button type="button" className="cal-nav" onClick={prev} aria-label={`Previous month, ${MONTHS[(ym.m + 11) % 12]}`}><Icon name="chevron" size={20} stroke={2.4} className="flip" /></button>
          <span className="cal-month"><b>{MONTHS[ym.m]}</b> {ym.y}
            {!isNow && <button type="button" className="cal-today" onClick={() => setYm({ y: today.getFullYear(), m: today.getMonth() })}>Today</button>}
          </span>
          <button type="button" className="cal-nav" onClick={next} aria-label={`Next month, ${MONTHS[(ym.m + 1) % 12]}`}><Icon name="chevron" size={20} stroke={2.4} /></button>
        </div>
        <div className="cal-tools">
          <p className="cal-legend"><i className="page" />Your pages <i className="saved" />Saved</p>
          <button type="button" className="cal-fold" aria-expanded={open} onClick={toggle}>
            {open ? "Hide month" : "Show month"} <Icon name="chevron" size={14} stroke={2.6} />
          </button>
        </div>
        {grid(!open)}
      </div>

      <CalendarExtras />
      <p className="cal-sec">{sel ? `On ${shortDate(sel)}` : "Coming up"}{sel && <button type="button" onClick={() => setSel(null)}>Show all</button>}</p>
      {shown.length === 0 && <p className="hint">{sel ? "Nothing on this day." : "Nothing in the next 60 days."}</p>}
      <ul className="cal-list">
        {shown.map(({ e, days, iso }) => (
          <li key={e.key} className={`cal-item ${e.kind}`}>
            <span className="cal-item-txt">
              <b>{e.title} <small>· {e.sub}</small></b>
              <span>{iso.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })} · {days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}</span>
              {e.kind === "page" && e.page && <small className="cal-item-note">{e.page.wishCount} wish{e.page.wishCount === 1 ? "" : "es"} · {pageStatus(e.page).phase === "countdown" ? `opens in ${span(pageStatus(e.page).revealAt - Date.now())}` : "open now"}</small>}
              {e.note && <small className="cal-item-note"><Icon name="bell" size={12} /> {e.note}</small>}
            </span>
            {e.kind === "page" && e.page
              ? <Link className="cal-btn soft" href={`/b/${e.page.slug}`}>Page live</Link>
              : e.action}
          </li>
        ))}
      </ul>
    </div>
  );
}
