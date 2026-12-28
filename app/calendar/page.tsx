"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import AppShell from "@/components/app/AppShell";
import { Icon } from "@/components/app/icons";
import { pageStatus, span, useMyPages } from "@/components/app/data";
import { CalendarAside, CalendarExtras, useCalendarSaved, type CalEntry } from "@/components/app/CalendarExtras";
import { shortDate } from "@/lib/time";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Calendar: your pages, plus friends' and family birthdays you save (board 9). */
export default function CalendarPage() {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  return (
    <AppShell tab="cal" title={<h1>{MONTHS[ym.m]} <span>{ym.y}</span></h1>} aside={<CalendarAside />}>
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

  // Once the month grid has scrolled away, a slim bar pins at the top: the month and the week you're in.
  // Tap it for the full month over the list; pick a day or tap again to fold it back (board 33).
  const gridRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = gridRef.current, sheet = el?.closest(".app-sheet") as HTMLElement | null;
    if (!el || !sheet) return;
    const on = () => {
      const gone = el.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top < 24;
      setPinned(gone);
      if (!gone) setOpen(false);
    };
    // With only a few birthdays the page is too short to scroll the month away, and the bar would never come.
    // Keep enough room below the month that it can always scroll out of view (#94).
    const cal = el.closest(".cal") as HTMLElement | null;
    const room = () => {
      if (!cal) return;
      const below = el.getBoundingClientRect().bottom - cal.getBoundingClientRect().top;
      cal.style.minHeight = `${Math.ceil(below + sheet.clientHeight)}px`;
    };
    const ro = new ResizeObserver(room); ro.observe(sheet); ro.observe(el); room();
    sheet.addEventListener("scroll", on, { passive: true }); on();
    return () => { sheet.removeEventListener("scroll", on); ro.disconnect(); };
  }, []);
  // The week shown in the bar: the picked day's, else today's in this month, else the month's first week.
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
              onClick={() => { setSel(sel === iso ? null : iso); setOpen(false); }}>
              <b>{d}</b>
              <span className="cal-dots">{list.slice(0, 3).map((e) => <i key={e.key} className={e.kind} />)}</span>
            </button>
          );
        })}
      </div>

  );

  return (
    <div className="cal">
      {pinned && (
        <div className="cal-pin">
          <div className={`cal-pin-in${open ? " open" : ""}`}>
            <button type="button" className="cal-pin-bar" aria-expanded={open} onClick={() => setOpen(!open)}>
              {/* Open, the month's own header names it, so the bar doesn't repeat it */}
              <span>{open ? "" : `${MONTHS[ym.m]} ${ym.y}`}</span>
              <small>{open ? "Hide month" : "Full month"} <Icon name="chevron" size={14} stroke={2.6} /></small>
            </button>
            {open && (
              <div className="cal-head">
                <button type="button" className="cal-nav" onClick={prev} aria-label={`Previous month, ${MONTHS[(ym.m + 11) % 12]}`}><Icon name="chevron" size={20} stroke={2.4} className="flip" /></button>
                <span className="cal-month"><b>{MONTHS[ym.m]}</b> {ym.y}</span>
                <button type="button" className="cal-nav" onClick={next} aria-label={`Next month, ${MONTHS[(ym.m + 1) % 12]}`}><Icon name="chevron" size={20} stroke={2.4} /></button>
              </div>
            )}
            {grid(!open)}
          </div>
        </div>
      )}
      <div className="cal-head">
        <button type="button" className="cal-nav" onClick={prev} aria-label={`Previous month, ${MONTHS[(ym.m + 11) % 12]}`}><Icon name="chevron" size={20} stroke={2.4} className="flip" /></button>
        <span className="cal-month"><b>{MONTHS[ym.m]}</b> {ym.y}
          {!isNow && <button type="button" className="cal-today" onClick={() => setYm({ y: today.getFullYear(), m: today.getMonth() })}>Today</button>}
        </span>
        <button type="button" className="cal-nav" onClick={next} aria-label={`Next month, ${MONTHS[(ym.m + 1) % 12]}`}><Icon name="chevron" size={20} stroke={2.4} /></button>
      </div>
      <p className="cal-legend"><i className="page" />Your pages <i className="saved" />Saved birthdays <span className="cal-swipe">· swipe to change month</span></p>
      <div ref={gridRef}>{grid(false)}</div>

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
