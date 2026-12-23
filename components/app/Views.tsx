"use client";

import { useState } from "react";
import Sheet from "@/components/owner/Sheet";
import { Icon } from "./icons";
import type { PageRow } from "./data";

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** Home card row: how many guests have seen this page (design board 24). */
export function ViewsRow({ p, onInvite }: { p: PageRow; onInvite: () => void }) {
  const [open, setOpen] = useState(false);
  const v = p.views;
  if (!v) return null; // counts not available (older database): show nothing rather than a wrong number
  if (v.guests === 0) {
    return (
      <div className="ev-views none">
        <Icon name="eye" size={18} /><span>No guests yet <small>· your own visits don’t count</small></span>
        <button type="button" onClick={onInvite}>Invite</button>
      </div>
    );
  }
  return (
    <>
      <button type="button" className="ev-views" onClick={() => setOpen(true)}
        aria-label={`${p.firstName}'s page: ${plural(v.guests, "guest")} ${v.guests === 1 ? "has" : "have"} seen it${v.today ? `, ${v.today} new today` : ""}. Open views`}>
        <Icon name="eye" size={18} />
        <span><b>{plural(v.guests, "guest")}</b> {v.guests === 1 ? "has" : "have"} seen it</span>
        {v.today > 0 && <em>+{v.today} today</em>}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M9 6l6 6-6 6" /></svg>
      </button>
      {open && <ViewsSheet p={p} onClose={() => setOpen(false)} onInvite={() => { setOpen(false); onInvite(); }} />}
    </>
  );
}

/** Views for one page: totals and new guests per day for the last 7 days (design board 25). */
export function ViewsSheet({ p, onClose, onInvite }: { p: PageRow; onClose: () => void; onInvite: () => void }) {
  const v = p.views ?? { guests: 0, today: 0, days: [0, 0, 0, 0, 0, 0, 0] };
  const days = v.days.length === 7 ? v.days : [0, 0, 0, 0, 0, 0, v.today];
  return (
    <Sheet title={`${p.firstName}’s page`} sub="Views" onClose={onClose}
      foot={<button type="button" className="ps-go" onClick={onInvite}>Invite more guests</button>}>
      <div className="vw-stats">
        <div><b>{v.guests}</b><span>{v.guests === 1 ? "guest has" : "guests have"} seen it</span></div>
        <div className="hl"><b>+{v.today}</b><span>new today</span></div>
        <div><b>{p.wishCount}</b><span>{p.wishCount === 1 ? "wish" : "wishes"}</span></div>
      </div>
      <WeekBars days={days} />
    </Sheet>
  );
}

/**
 * New guests per day, oldest first, today last (board 25): thin bars on one baseline, numbers only on the
 * busiest day and today, every day's number on tap, hover or keyboard focus (each day is a labelled button).
 */
export function WeekBars({ days, now = new Date() }: { days: number[]; now?: Date }) {
  const [on, setOn] = useState<number | null>(null);
  const dates = days.map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - (days.length - 1 - i)); return d; });
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(undefined, o);
  const long = (i: number) => (i === days.length - 1 ? "Today" : fmt(dates[i], { weekday: "short", day: "numeric", month: "short" }));
  const max = Math.max(...days);
  const total = days.reduce((a, b) => a + b, 0);
  const peak = max > 0 ? days.lastIndexOf(max) : -1;
  const guests = (n: number) => `${n} new guest${n === 1 ? "" : "s"}`;
  return (
    <section className="wb" aria-labelledby="wb-h">
      <div className="wb-head">
        <h3 id="wb-h">New guests · last 7 days</h3>
        <span><b>{total}</b> this week</span>
      </div>
      <p className="wb-insight">
        {max === 0 ? "No new guests this week yet. Share the link to get the first ones."
          : <>Busiest day: <b>{peak === days.length - 1 ? "today" : long(peak)}</b>, {guests(max)}. Tap a day for its number.</>}
      </p>
      <div className="wb-plot" role="group" aria-label="New guests per day" onPointerLeave={() => setOn(null)}>
        {days.map((n, i) => {
          const h = max ? Math.round((n / max) * 110) : 0;
          const showLabel = n > 0 && (i === peak || i === days.length - 1) && on !== i;
          return (
            <button key={i} type="button" aria-label={`${long(i)}: ${guests(n)}`} className={`wb-col ${i === days.length - 1 ? "today" : ""} ${on === i ? "on" : ""}`}
              onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}>
              {n > 0 ? <i style={{ height: h }} /> : <i className="zero" />}
              {showLabel && <em aria-hidden style={{ bottom: h + 6 }}>{n}</em>}
              {on === i && <span className="wb-tip" aria-hidden style={{ bottom: h + 12 }}><b>{guests(n)}</b><small>{long(i)}</small></span>}
            </button>
          );
        })}
      </div>
      <div className="wb-x" aria-hidden>
        {days.map((_, i) => (
          <span key={i} className={i === days.length - 1 ? "today" : ""}>
            <span>{i === days.length - 1 ? "Today" : fmt(dates[i], { weekday: "short" })}</span>
            <small>{fmt(dates[i], { day: "numeric" })}</small>
          </span>
        ))}
      </div>
    </section>
  );
}
