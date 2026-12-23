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
  const max = Math.max(1, ...days);
  const labels = days.map((_, i) => {
    if (i === 6) return "Today";
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return d.toLocaleDateString(undefined, { weekday: "short" });
  });
  return (
    <Sheet title={`${p.firstName}’s page`} sub="Views" onClose={onClose}
      foot={<button type="button" className="ps-go" onClick={onInvite}>Invite more guests</button>}>
      <div className="vw-stats">
        <div><b>{v.guests}</b><span>{v.guests === 1 ? "guest has" : "guests have"} seen it</span></div>
        <div className="hl"><b>+{v.today}</b><span>new today</span></div>
        <div><b>{p.wishCount}</b><span>{p.wishCount === 1 ? "wish" : "wishes"}</span></div>
      </div>
      <p className="vw-h">New guests, last 7 days</p>
      <ol className="vw-bars" role="img" aria-label={`New guests per day: ${days.map((n, i) => `${labels[i]} ${n}`).join(", ")}`}>
        {days.map((n, i) => (
          <li key={i} className={i === 6 ? "today" : ""}>
            <span>{n}</span>
            <i style={{ height: n ? `${Math.max(6, Math.round((n / max) * 92))}px` : "2px" }} className={n ? "" : "zero"} />
            <small>{labels[i]}</small>
          </li>
        ))}
      </ol>
      <p className="vw-note"><Icon name="lock" size={18} />Each phone or computer counts once, even in private browsing. You never see who they are, and your own visits don’t count.</p>
    </Sheet>
  );
}
