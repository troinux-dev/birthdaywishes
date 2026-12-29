"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/app/AppShell";
import { Icon } from "@/components/app/icons";
import { pageStatus, readDone, readSeen, span, useMyPages, writeDone, writeSeen } from "@/components/app/data";
import { Schedules, useSavedAlerts, type AlertItem } from "@/components/app/AlertsExtras";
import { useStuck } from "@/components/app/useStuck";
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
  const { pages, notices, setNotices, transfers, reload } = useMyPages();
  const saved = useSavedAlerts(pages);
  const now = Date.now();

  const items = useMemo<AlertItem[]>(() => {
    const out: AlertItem[] = [];
    // Notices (page hidden or restored, transfers). A transfer you can still undo offers Undo beside OK.
    for (const n of notices) {
      const isTransfer = !!n.transfer_id || /’s page (is yours now|was transferred|went back)$/.test(n.title);
      const undo = n.transfer_id ? transfers.find((t) => t.id === n.transfer_id && t.status === "accepted" && Date.parse(t.undo_until ?? "") > now) : undefined;
      out.push({ id: `notice:${n.id}`, tone: n.tone === "warn" ? "warn" : n.tone === "good" ? "good" : "info", icon: isTransfer ? "transfer" : "shield", title: n.title, body: n.body, at: 0, notice: n.id, undo: undo && { id: undo.id, name: undo.first_name, to: undo.to_email, left: span(Date.parse(undo.undo_until ?? "") - now) } });
    }
    for (const p of pages ?? []) {
      if (p.moderation === "hidden") out.push({ id: `hidden:${p.id}`, tone: "warn", icon: "shield", title: `${p.firstName}’s page is hidden`, body: "Reported and hidden while it's reviewed. Open Home to see why and ask for a review.", at: 0, href: "/" });
      const st = pageStatus(p, now);
      if (st.phase === "celebration") out.push({ id: `today:${p.id}:${p.celebrateOn}`, tone: "good", icon: "party", title: `It’s ${p.firstName}’s day!`, body: `${p.wishCount} wish${p.wishCount === 1 ? "" : "es"} revealed. Wishes close in ${span(st.closesAt - now)}.`, at: st.revealAt, href: `/b/${p.slug}`, cta: "Open" });
      else if (st.phase === "countdown" && st.revealAt - now < 10 * 86400_000) out.push({ id: `soon:${p.id}:${p.celebrateOn}`, tone: "info", icon: "clock", title: `${p.firstName}’s page opens in ${span(st.revealAt - now)}`, body: `${p.wishCount} sealed wish${p.wishCount === 1 ? "" : "es"} so far. Invite more people before the day.`, at: st.revealAt, href: `/b/${p.slug}`, cta: "Invite" });
    }
    out.push(...saved);
    return out.sort((a, b) => (a.tone === "warn" ? -1 : 0) - (b.tone === "warn" ? -1 : 0) || a.at - b.at);
  }, [pages, notices, saved, now, transfers]);

  // Opening Alerts marks everything here as seen (clears the badge).
  const seen = useMemo(() => new Set(readSeen()), []);
  useEffect(() => { if (pages) writeSeen([...readSeen(), ...items.map((i) => i.id)]); }, [pages, items]);

  const [view, setView] = useState<"alerts" | "schedules">("alerts");
  const [done, setDone] = useState<string[]>([]);
  const [showDone, setShowDone] = useState(false);
  useEffect(() => { setDone(readDone()); }, []);
  const doneSet = new Set(done);
  const open = items.filter((a) => !doneSet.has(a.id));
  const viewed = items.filter((a) => doneSet.has(a.id));
  const markDone = async (list: AlertItem[]) => {
    for (const a of list) if (a.notice) await supabase().rpc("dismiss_notice", { p_id: a.notice });
    const notices = new Set(list.filter((a) => a.notice).map((a) => a.notice));
    if (notices.size) setNotices((all) => all.filter((x) => !notices.has(x.id)));
    const next = [...done, ...list.filter((a) => !a.notice).map((a) => a.id)];
    setDone(next); writeDone(next);
  };
  const restore = (a: AlertItem) => { const next = done.filter((x) => x !== a.id); setDone(next); writeDone(next); };
  useEffect(() => { if (new URLSearchParams(window.location.search).get("view") === "schedules") setView("schedules"); }, []);
  const [tabsRef, tabsStuck] = useStuck<HTMLDivElement>();

  return (
    <div className="al">
      {/* The Alerts / Schedules tabs stay pinned under the header while the list scrolls (#125) */}
      <div ref={tabsRef} className={`al-tabs${tabsStuck ? " stuck" : ""}`}>
        <div className="seg" role="tablist" aria-label="Alerts">
          <button type="button" role="tab" aria-selected={view === "alerts"} onClick={() => setView("alerts")}>Alerts{open.length ? ` · ${open.length}` : ""}</button>
          <button type="button" role="tab" aria-selected={view === "schedules"} onClick={() => setView("schedules")}>Schedules</button>
        </div>
      </div>
      {view === "schedules" ? <Schedules pages={pages ?? []} /> : pages === null ? <p className="hint">Loading…</p> : (
        <>
          {open.length > 0 && (
            <div className="al-tools">
              <span>{open.length} alert{open.length === 1 ? "" : "s"}</span>
              <button type="button" className="al-markall" onClick={() => markDone(open)}>Mark all as viewed</button>
            </div>
          )}
          {open.length === 0 ? (
            <div className="al-empty"><Icon name="bell" size={28} /><b>You’re all caught up</b><p>Reminders for your pages and saved birthdays show up here.</p></div>
          ) : (
            <ul className="al-list">
              {open.map((a) => (
                <li key={a.id} className={`al-item ${a.tone} ${seen.has(a.id) ? "" : "new"}`}>
                  <span className="al-ico"><Icon name={a.icon} size={18} stroke={2} /></span>
                  <span className="al-txt"><b>{a.title}</b><span>{a.body}</span></span>
                  {a.notice ? <NoticeActions a={a} onOk={() => markDone([a])} onUndone={() => { setNotices((all) => all.filter((x) => x.id !== a.notice)); reload(); }} /> : a.href ? <Link className="al-btn" href={a.href}>{a.cta ?? "Open"}</Link> : a.action}
                  {!a.notice && <button type="button" className="al-x" aria-label={`Mark “${a.title}” as viewed`} title="Mark as viewed" onClick={() => markDone([a])}><Icon name="x" size={16} stroke={2.2} /></button>}
                </li>
              ))}
            </ul>
          )}
          {viewed.length > 0 && (
            <div className="al-viewed">
              <button type="button" className="al-showdone" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>Viewed · {viewed.length} {showDone ? "▴" : "▾"}</button>
              {showDone && (
                <ul className="al-list">
                  {viewed.map((a) => (
                    <li key={a.id} className="al-item done">
                      <span className="al-ico"><Icon name="check" size={16} stroke={2.2} /></span>
                      <span className="al-txt"><b>{a.title}</b><span>{a.body}</span></span>
                      <button type="button" className="al-restore" onClick={() => restore(a)}>Restore</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** A notice's buttons: OK clears it; a transfer you can still reverse also gets Undo (board 29, screen 5). */
function NoticeActions({ a, onOk, onUndone }: { a: AlertItem; onOk: () => void; onUndone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const undo = async () => {
    if (!a.undo || !confirm(`Take ${a.undo.name}’s page back? ${a.undo.to} will keep it view only.`)) return;
    setBusy(true); setErr(null);
    const { error } = await supabase().rpc("undo_page_transfer", { p_transfer_id: a.undo.id });
    setBusy(false);
    if (error) setErr(error.message); else onUndone();
  };
  return (
    <span className="al-acts">
      <button type="button" className="al-ok" disabled={busy} onClick={onOk}>OK</button>
      {a.undo && <button type="button" className="al-btn al-undo" disabled={busy} onClick={undo}>{busy ? "Undoing…" : `Undo · ${a.undo.left}`}</button>}
      {err && <em className="errors" role="alert">{err}</em>}
    </span>
  );
}
