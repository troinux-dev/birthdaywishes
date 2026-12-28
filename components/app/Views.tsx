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

/** Views for one page: totals, and guests vs wishes per day for the last 7 days (design board 25). */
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
      <WeekBars guests={days} wishes={p.wishDays?.length === 7 ? p.wishDays : [0, 0, 0, 0, 0, 0, 0]} />
    </Sheet>
  );
}


/**
 * Guests vs wishes per day, oldest first, today last (board 25): grouped thin bars on one baseline with a legend,
 * numbers only on each series' busiest day, both numbers for a day on tap, hover or keyboard focus.
 */
export function WeekBars({ guests, wishes, now = new Date() }: { guests: number[]; wishes: number[]; now?: Date }) {
  const [on, setOn] = useState<number | null>(null);
  const n = guests.length;
  const dates = guests.map((_, i) => { const d = new Date(now); d.setDate(d.getDate() - (n - 1 - i)); return d; });
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(undefined, o);
  const long = (i: number) => (i === n - 1 ? "Today" : fmt(dates[i], { weekday: "short", day: "numeric", month: "short" }));
  const max = Math.max(1, ...guests, ...wishes);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const tg = sum(guests), tw = sum(wishes);
  const gPeak = Math.max(...guests) > 0 ? guests.lastIndexOf(Math.max(...guests)) : -1;
  const wPeak = Math.max(...wishes) > 0 ? wishes.lastIndexOf(Math.max(...wishes)) : -1;
  const h = (x: number) => Math.round((x / max) * 104);
  const g = (x: number) => plural(x, "guest", "guests");
  const w = (x: number) => plural(x, "wish", "wishes");
  return (
    <section className="wb" aria-labelledby="wb-h">
      <h3 id="wb-h" className="wb-title">Guests vs wishes · last 7 days</h3>
      <p className="wb-insight">
        {tg + tw === 0 ? "No new guests or wishes this week yet. Share the link to get the first ones."
          : <><b>{g(tg)}</b> and <b>{w(tw)}</b> this week.{gPeak >= 0 && <> Busiest day: <b>{gPeak === n - 1 ? "today" : long(gPeak)}</b>.</>} Tap a day for its numbers.</>}
      </p>
      <div className="wb-legend" aria-hidden><span><i className="g" />Guests</span><span><i className="w" />Wishes</span></div>
      <div className="wb-plot" role="group" aria-label="Guests and wishes per day" onPointerLeave={() => setOn(null)}>
        {guests.map((gv, i) => {
          const wv = wishes[i] ?? 0;
          return (
            <button key={i} type="button" aria-label={`${long(i)}: ${g(gv)}, ${w(wv)}`} className={`wb-col ${i === n - 1 ? "today" : ""} ${on === i ? "on" : ""}`}
              onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}>
              <span className="wb-pair">
                <span className="wb-bar g">{gv > 0 ? <i style={{ height: h(gv) }} /> : <i className="zero" />}{i === gPeak && on !== i && <em aria-hidden style={{ bottom: h(gv) + 4 }}>{gv}</em>}</span>
                <span className="wb-bar w">{wv > 0 ? <i style={{ height: h(wv) }} /> : <i className="zero" />}{i === wPeak && on !== i && <em aria-hidden style={{ bottom: h(wv) + 4 }}>{wv}</em>}</span>
              </span>
              {on === i && (
                // Above the bars when there's room; beside them (towards the middle) when the day is tall.
                <span className={`wb-tip ${h(Math.max(gv, wv)) + 12 + 66 > 128 ? (i < n / 2 ? "side r" : "side l") : ""}`} aria-hidden
                  style={{ bottom: h(Math.max(gv, wv)) + 12 + 66 > 128 ? Math.max(0, 128 - 66 - 4) : h(Math.max(gv, wv)) + 12 }}>
                  <small>{long(i)}</small>
                  <span><i className="g" /><b>{gv}</b> {gv === 1 ? "guest" : "guests"}</span>
                  <span><i className="w" /><b>{wv}</b> {wv === 1 ? "wish" : "wishes"}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="wb-x" aria-hidden>
        {guests.map((_, i) => (
          <span key={i} className={i === n - 1 ? "today" : ""}>
            <span>{i === n - 1 ? "Today" : fmt(dates[i], { weekday: "short" })}</span>
            <small>{fmt(dates[i], { day: "numeric" })}</small>
          </span>
        ))}
      </div>
    </section>
  );
}
