"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/app/AppShell";
import { Icon } from "@/components/app/icons";
import { pageStatus, readSeen, span, useMyPages, writeSeen } from "@/components/app/data";
import { Schedules, useSavedAlerts, type AlertItem } from "@/components/app/AlertsExtras";
import { supabase } from "@/lib/supabase";

/** Alerts: reminders and notices, each with one tap to act (board 11). */
export default function AlertsPage() {
  return (
    <AppShell tab="alerts" title={<h1>Alerts</h1>}>
      <AlertsBody />
    </AppShell>
  );
}

function AlertsBody() {
  const { pages, notices, setNotices } = useMyPages();
  const saved = useSavedAlerts();
  const now = Date.now();

  const items = useMemo<AlertItem[]>(() => {
    const out: AlertItem[] = [];
    for (const n of notices) out.push({ id: `notice:${n.id}`, tone: n.tone === "warn" ? "warn" : "info", icon: "shield", title: n.title, body: n.body, at: 0, notice: n.id });
    for (const p of pages ?? []) {
      if (p.moderation === "hidden") out.push({ id: `hidden:${p.id}`, tone: "warn", icon: "shield", title: `${p.firstName}’s page is hidden`, body: "Reported and hidden while it's reviewed. Open Home to see why and ask for a review.", at: 0, href: "/" });
      const st = pageStatus(p, now);
      if (st.phase === "celebration") out.push({ id: `today:${p.id}:${p.celebrateOn}`, tone: "good", icon: "party", title: `It’s ${p.firstName}’s day!`, body: `${p.wishCount} wish${p.wishCount === 1 ? "" : "es"} revealed. Wishes close in ${span(st.closesAt - now)}.`, at: st.revealAt, href: `/b/${p.slug}`, cta: "Open" });
      else if (st.phase === "countdown" && st.revealAt - now < 10 * 86400_000) out.push({ id: `soon:${p.id}:${p.celebrateOn}`, tone: "info", icon: "clock", title: `${p.firstName}’s page opens in ${span(st.revealAt - now)}`, body: `${p.wishCount} sealed wish${p.wishCount === 1 ? "" : "es"} so far. Invite more people before the day.`, at: st.revealAt, href: `/b/${p.slug}`, cta: "Invite" });
    }
    out.push(...saved);
    return out.sort((a, b) => (a.tone === "warn" ? -1 : 0) - (b.tone === "warn" ? -1 : 0) || a.at - b.at);
  }, [pages, notices, saved, now]);

  // Opening Alerts marks everything here as seen (clears the badge).
  const seen = useMemo(() => new Set(readSeen()), []);
  useEffect(() => { if (pages) writeSeen([...readSeen(), ...items.map((i) => i.id)]); }, [pages, items]);

  const [view, setView] = useState<"alerts" | "schedules">("alerts");
  useEffect(() => { if (new URLSearchParams(window.location.search).get("view") === "schedules") setView("schedules"); }, []);

  return (
    <div className="al">
      <div className="seg" role="tablist" aria-label="Alerts">
        <button type="button" role="tab" aria-selected={view === "alerts"} onClick={() => setView("alerts")}>Alerts{items.length ? ` · ${items.length}` : ""}</button>
        <button type="button" role="tab" aria-selected={view === "schedules"} onClick={() => setView("schedules")}>Schedules</button>
      </div>
      {view === "schedules" ? <Schedules pages={pages ?? []} /> : pages === null ? <p className="hint">Loading…</p> : items.length === 0 ? (
        <div className="al-empty"><Icon name="bell" size={28} /><b>You’re all caught up</b><p>Reminders for your pages and saved birthdays show up here.</p></div>
      ) : (
        <ul className="al-list">
          {items.map((a) => (
            <li key={a.id} className={`al-item ${a.tone} ${seen.has(a.id) ? "" : "new"}`}>
              <span className="al-ico"><Icon name={a.icon} size={18} stroke={2} /></span>
              <span className="al-txt"><b>{a.title}</b><span>{a.body}</span></span>
              {a.notice ? (
                <button type="button" className="al-btn" onClick={async () => {
                  await supabase().rpc("dismiss_notice", { p_id: a.notice });
                  setNotices((all) => all.filter((x) => x.id !== a.notice));
                }}>OK</button>
              ) : a.href ? <Link className="al-btn" href={a.href}>{a.cta ?? "Open"}</Link> : a.action}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
