"use client";

import AdminPricing from "./AdminPricing";
import Link from "next/link";
import SignedInMenu from "@/components/app/SignedInMenu";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/AuthProvider";
import LogoMark from "@/components/LogoMark";
import { MEDIA_BUCKET, supabase } from "@/lib/supabase";
import { BRAND } from "@/lib/brand";
import { themeById } from "@/lib/themes";
import { Icon } from "@/components/app/icons";
import { BarChart, LineChart, StackedBarChart, bucketLabel, type Unit } from "./Charts";

// Validated dark-mode pair (dataviz validator): Free blue, Paid gold. Pages purple.
const C = { pages: "#9B6BFF", free: "#3D8EF5", paid: "#C48A12", guests: "#E07A3C" };
const PHASE: Record<string, { label: string; color: string }> = {
  countdown: { label: "Countdown", color: "#4DA3FF" },
  celebration: { label: "Celebration", color: "#9B6BFF" },
  memories: { label: "Memories", color: "rgba(255,255,255,.45)" },
};
const REASON: Record<string, string> = {
  wrong: "Wrong or outdated details", inappropriate: "Inappropriate content", privacy: "Privacy: please remove", other: "Something else",
};
const RANGES = [{ id: "30", days: 30, label: "30 days" }, { id: "90", days: 90, label: "90 days" },
  { id: "365", days: 365, label: "12 months" }, { id: "all", days: null, label: "All time" }] as const;
type Tab = "overview" | "accounts" | "finance" | "reports";

type Row = { code: string; account?: string; created: string; phase: string; theme?: string; plan: string;
  wishes: number; images: number; videos: number; reports?: number; hidden: boolean };
type Analytics = {
  unit: Unit;
  totals: { pages: number; pages_new_bucket: number; accounts: number; free: number; paid: number; accounts_new_bucket: number; wishes: number; open_reports: number };
  now: { countdown: number; celebration: number; memories: number; hidden: number };
  pages_series: { t: string; n: number }[];
  accounts_series: { t: string; free: number; paid: number }[];
  rows: Row[];
};
type Finance = {
  unit: Unit; revenue: null | number; accounts: number; paid_accounts: number; paid_new: number;
  pages: { paid: number; free: number; paid_live: number; free_live: number };
  series: { t: string; paid: number; free: number }[];
  paying: { code: string; since: string | null; pages: number; live: number }[];
  rows: Row[];
};
type Account = { code: string; joined: string | null; last_seen: string | null; verified: boolean; via: string; plan: string; admin: boolean; pages: Row[] };
type Report = { reason: string; note: string; email: string; at: string };
type Item = { id: string; slug: string; name: string; owner: string; moderation: "ok" | "hidden"; moderation_note: string | null;
  review_requested_at: string | null; first_at: string; reports: Report[] };

const fmt = (n: number) => n.toLocaleString();
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : "0%");
const unitWord = (u: Unit) => (u === "day" ? "today" : u === "week" ? "this week" : "this month");
function ago(iso: string) {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 60) return `${Math.max(1, m)} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  const d = Math.round(m / 1440);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/** The metric cards render into the pinned strip at the top of the admin page. */
const PinSlot = createContext<HTMLElement | null>(null);
function Pinned({ children }: { children: React.ReactNode }) {
  const el = useContext(PinSlot);
  return el ? createPortal(<div className="adm-tiles pinned">{children}</div>, el) : null;
}

function Tile({ label, value, sub, color }: { label: string; value: string; sub: React.ReactNode; color?: string }) {
  return (
    <div className="adm-tile">
      <span className="adm-tile-label">{color && <i style={{ background: color }} />}{label}</span>
      <b>{value}</b>
      <small>{sub}</small>
    </div>
  );
}
/** An info icon that shows an explanation on hover or tap (closes on an outside tap or Escape). The panel spans its card. */
function InfoTip({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <span ref={box} className="adm-info" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-label={`About ${label}`} aria-expanded={open} aria-describedby={open ? id : undefined} onClick={() => setOpen(!open)}><Icon name="info" size={15} /></button>
      {open && <span id={id} role="tooltip" className="adm-info-tip">{children}</span>}
    </span>
  );
}

function Card({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return <section className="adm-card"><header><h3>{title} <InfoTip label={title}>{sub}</InfoTip></h3></header>{children}</section>;
}
const Phase = ({ p }: { p: string }) => (
  <span className="adm-phase"><i style={{ background: PHASE[p]?.color }} />{PHASE[p]?.label ?? p}</span>
);
const Plan = ({ p }: { p: string }) => <span className={`adm-plan ${p}`}>{p === "paid" ? "Paid" : "Free"}</span>;

export default function AdminApp() {
  const { session, isAdmin, authReady } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("365");
  const [an, setAn] = useState<Analytics | null>(null);
  const [fin, setFin] = useState<Finance | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "finance" || t === "reports" || t === "overview" || t === "accounts") setTab(t);
  }, []);
  const go = (t: Tab) => { setTab(t); window.history.replaceState(null, "", t === "overview" ? "/admin" : `/admin?tab=${t}`); };

  const days = RANGES.find((r) => r.id === range)!.days;
  const loadReports = useCallback(async () => {
    const { data, error } = await supabase().rpc("admin_reports");
    if (error) setErr(error.message); else setItems(data ?? []);
  }, []);
  useEffect(() => {
    if (!isAdmin || tab === "accounts" || tab === "reports") return;
    let live = true;
    setErr(null);
    const sb = supabase();
    const call = tab === "finance" ? sb.rpc("admin_finance", { p_days: days }) : sb.rpc("admin_analytics", { p_days: days });
    call.then(({ data, error }) => {
      if (!live) return;
      if (error) setErr(error.message);
      else if (tab === "finance") setFin(data); else setAn(data);
    });
    return () => { live = false; };
  }, [isAdmin, tab, days]);
  useEffect(() => { if (isAdmin) loadReports(); }, [isAdmin, loadReports]);

  if (!authReady) return <main className="adm"><p className="adm-hint">Loading…</p></main>;
  if (!session || !isAdmin) {
    return (
      <main className="adm adm-gate">
        <LogoMark size={56} />
        <h1>Admins only</h1>
        <p>{session ? "This account isn’t an admin." : "Sign in with an admin account to continue."}</p>
        <Link className="add-btn" href="/">Back to {BRAND.name}</Link>
      </main>
    );
  }
  const open = items?.length ?? 0;

  return (
    <main className="adm">
      <PinSlot.Provider value={slot}>
      <div className="adm-pin">
      <header className="adm-top">
        <Link href="/" className="adm-brand"><LogoMark size={36} /><span>{BRAND.name}</span><em>ADMIN</em></Link>
        <span className="adm-who"><span className="adm-email">{session.user.email} · </span><button type="button" onClick={() => supabase().auth.signOut()}>Sign out</button></span>
      </header>
      <div className="adm-bar">
        <nav className="adm-tabs" aria-label="Admin sections">
          {([["overview", "Overview"], ["accounts", "Accounts"], ["finance", "Finance"], ["reports", `Reported pages${open ? ` · ${open}` : ""}`]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => go(id)}>{label}</button>
          ))}
          <Link href="/">My pages</Link>
        </nav>
        {(tab === "overview" || tab === "finance") && (
          <div className="adm-range" role="group" aria-label="Time range">
            {RANGES.map((r) => <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)}>{r.label}</button>)}
          </div>
        )}
      </div>
      <div ref={setSlot} className="adm-pin-tiles" />
      </div>
      {err && <p className="errors" role="alert">{err}</p>}
      {tab === "overview" && <Overview a={an} rangeLabel={RANGES.find((r) => r.id === range)!.label} openReports={open} />}
      {tab === "accounts" && <Accounts />}
      {tab === "finance" && <FinanceTab f={fin} />}
      {tab === "reports" && <Reports items={items} reload={loadReports} />}
      </PinSlot.Provider>
      <SignedInMenu tab="acct" />
    </main>
  );
}

function RowsTable({ rows, cols, empty }: { rows: Row[]; cols: ("created" | "phase" | "theme" | "plan" | "account" | "reports")[]; empty: string }) {
  const [n, setN] = useState(25);
  if (!rows.length) return <p className="adm-hint">{empty}</p>;
  return (
    <>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr>
            <th>Page ID</th>
            {cols.includes("account") && <th>Account ID</th>}
            {cols.includes("created") && <th>Created</th>}
            {cols.includes("phase") && <th>Phase</th>}
            {cols.includes("theme") && <th>Theme</th>}
            {cols.includes("plan") && <th>Account</th>}
            <th className="num">Wishes</th><th className="num">Images</th><th className="num">Videos</th>
            {cols.includes("reports") && <th className="num">Reports</th>}
          </tr></thead>
          <tbody>
            {rows.slice(0, n).map((r) => (
              <tr key={r.code}>
                <td><code>{r.code}</code>{r.hidden && <span className="adm-hidden">hidden</span>}</td>
                {cols.includes("account") && <td><code>{r.account ?? "–"}</code></td>}
                {cols.includes("created") && <td>{day(r.created)}</td>}
                {cols.includes("phase") && <td><Phase p={r.phase} /></td>}
                {cols.includes("theme") && <td>{(r.theme && themeById(r.theme)?.name) || r.theme}</td>}
                {cols.includes("plan") && <td><Plan p={r.plan} /></td>}
                <td className="num">{fmt(r.wishes)}</td><td className="num">{fmt(r.images)}</td><td className="num">{fmt(r.videos)}</td>
                {cols.includes("reports") && <td className="num">{r.reports ? <span className="adm-open">{r.reports} open</span> : "–"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > n && <button type="button" className="ghost-sm adm-more" onClick={() => setN(n + 50)}>Show more ({rows.length - n} left)</button>}
    </>
  );
}

function Overview({ a, rangeLabel, openReports }: { a: Analytics | null; rangeLabel: string; openReports: number }) {
  if (!a) return <p className="adm-hint">Loading…</p>;
  const t = a.totals;
  return (
    <>
      <Pinned>
        <Tile label="Pages created" value={fmt(t.pages)} sub={`${rangeLabel} · +${fmt(t.pages_new_bucket)} ${unitWord(a.unit)}`} color={C.pages} />
        <Tile label="User accounts" value={fmt(t.accounts)} sub={<><b>{fmt(t.free)}</b> free · <b>{fmt(t.paid)}</b> paid · +{fmt(t.accounts_new_bucket)} {unitWord(a.unit)}</>} color={C.free} />
        <Tile label="Wishes left" value={fmt(t.wishes)} sub={rangeLabel} />
        <Tile label="Open reports" value={fmt(openReports)} sub={openReports ? "needs review" : "nothing to review"} />
        <Tile label="Live countdowns" value={fmt(a.now.countdown)} sub="right now · collecting wishes" color={PHASE.countdown.color} />
        <Tile label="Live celebrations" value={fmt(a.now.celebration)} sub="right now · 48-hour window" color={PHASE.celebration.color} />
        <Tile label="Memories" value={fmt(a.now.memories)} sub={`wishes closed${a.now.hidden ? ` · ${a.now.hidden} hidden` : ""}`} color={PHASE.memories.color} />
      </Pinned>
      <div className="adm-cards">
        <Card title={`Pages created per ${a.unit}`} sub={`New birthday pages, ${rangeLabel.toLowerCase()}`}>
          <BarChart data={a.pages_series} unit={a.unit} color={C.pages} noun={["page", "pages"]} />
        </Card>
        <Card title="User accounts over time" sub={`Free and paid accounts, ${rangeLabel.toLowerCase()}`}>
          <LineChart labels={a.accounts_series.map((s) => s.t)} unit={a.unit} noun="accounts"
            series={[{ name: "Free", color: C.free, values: a.accounts_series.map((s) => s.free) },
              { name: "Paid", color: C.paid, values: a.accounts_series.map((s) => s.paid) }]} />
        </Card>
      </div>
      <section className="adm-card">
        <header className="adm-row-head"><h3>All pages <em className="adm-total">{fmt(a.rows.length)}</em> <InfoTip label="All pages">Every page, whatever the time range. IDs are one-way codes: no names, links or photos, and rows can’t be opened.</InfoTip></h3></header>
        <RowsTable rows={a.rows} cols={["account", "created", "phase", "theme", "plan", "reports"]} empty="No pages yet." />
      </section>
    </>
  );
}

function FinanceTab({ f }: { f: Finance | null }) {
  const [plan, setPlan] = useState<"all" | "paid" | "free">("all");
  if (!f) return <p className="adm-hint">Loading…</p>;
  const total = f.pages.paid + f.pages.free;
  const rows = plan === "all" ? f.rows : f.rows.filter((r) => r.plan === plan);
  return (
    <>
      <Pinned>
        <Tile label="Revenue" value={f.revenue === null ? "–" : fmt(f.revenue)} sub="Subscriptions coming later" color={C.paid} />
        <Tile label="Paid accounts" value={fmt(f.paid_accounts)} sub={`of ${fmt(f.accounts)} accounts · ${pct(f.paid_accounts, f.accounts)} pay`} color={C.paid} />
        <Tile label="Pages on paid accounts" value={fmt(f.pages.paid)} sub={`${pct(f.pages.paid, total)} of all pages · ${fmt(f.pages.paid_live)} live now`} color={C.paid} />
        <Tile label="Pages on free accounts" value={fmt(f.pages.free)} sub={`${pct(f.pages.free, total)} of all pages · ${fmt(f.pages.free_live)} live now`} color={C.free} />
      </Pinned>
      <AdminPricing />
      <div className="adm-cards">
        <Card title="Revenue" sub="Appears once subscriptions launch">
          <div className="adm-empty-chart"><p>Every account is <b>Free</b> until its owner switches to <b>Paid</b>. Revenue per {f.unit} shows here when subscriptions launch.</p></div>
        </Card>
        <Card title="Pages created: paid vs free" sub="New pages by the owner’s plan">
          <LineChart labels={f.series.map((s) => s.t)} unit={f.unit} noun="pages"
            series={[{ name: "Free", color: C.free, values: f.series.map((s) => s.free) },
              { name: "Paid", color: C.paid, values: f.series.map((s) => s.paid) }]} />
        </Card>
      </div>
      <section className="adm-card">
        <header className="adm-row-head"><h3>Paying accounts <InfoTip label="Paying accounts">Accounts that make money, most pages first. Account IDs are one-way codes; no emails or names.</InfoTip></h3></header>
        {f.paying.length ? (
          <div className="adm-table-wrap"><table className="adm-table">
            <thead><tr><th>Account ID</th><th>Plan</th><th>Paying since</th><th className="num">Pages</th><th className="num">Live now</th></tr></thead>
            <tbody>{f.paying.map((p) => (
              <tr key={p.code}><td><code>{p.code}</code></td><td><Plan p="paid" /></td><td>{p.since ? day(p.since) : "–"}</td>
                <td className="num">{fmt(p.pages)}</td><td className="num">{fmt(p.live)}</td></tr>
            ))}</tbody>
          </table></div>
        ) : <p className="adm-hint">No paid accounts yet. Everyone is on Free until subscriptions launch.</p>}
      </section>
      <section className="adm-card">
        <header className="adm-row-head">
          <h3>Pages by plan</h3>
          <div className="adm-range sm" role="group" aria-label="Plan">
            {(["all", "paid", "free"] as const).map((p) => <button key={p} type="button" aria-pressed={plan === p} onClick={() => setPlan(p)}>{p === "all" ? "All" : p === "paid" ? "Paid" : "Free"}</button>)}
          </div>
        </header>
        <RowsTable rows={rows} cols={["account", "plan", "phase"]} empty={plan === "paid" ? "No pages on paid accounts yet." : "No pages yet."} />
      </section>
      <p className="adm-foot">Totals cover every page and account; the chart follows the time range. {bucketLabel(new Date().toISOString(), f.unit, true)} is still in progress.</p>
    </>
  );
}

function Reports({ items, reload }: { items: Item[] | null; reload: () => Promise<void> }) {
  if (!items) return <p className="adm-hint">Loading…</p>;
  return (
    <section className="adm-card">
      <header className="adm-row-head"><h3>Reported pages {items.length > 0 && <em className="adm-count">{items.length} open</em>} <InfoTip label="Reported pages">Only pages someone reported (or whose owner asked for a review) appear here. You can act on them until the report is closed.</InfoTip></h3></header>
      {items.length === 0 ? <p className="adm-hint">Nothing to review. Reported pages will show up here.</p> : (
        <ul className="adm-reports">{items.map((it) => <ReportItem key={it.id} it={it} reload={reload} />)}</ul>
      )}
    </section>
  );
}

function ReportItem({ it, reload }: { it: Item; reload: () => Promise<void> }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const counts = it.reports.reduce<Record<string, number>>((m, r) => ({ ...m, [r.reason]: (m[r.reason] ?? 0) + 1 }), {});
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const review = it.moderation === "hidden" && it.review_requested_at && it.reports.length === 0;
  const act = async (action: string) => {
    if (action === "delete" && !confirm(`Delete ${it.name}’s page with all its wishes, photos and videos? The owner is told it was removed.`)) return;
    setBusy(action); setErr(null);
    const sb = supabase();
    if (action === "delete") {
      for (const sub of ["images", "videos"]) {
        const { data } = await sb.storage.from(MEDIA_BUCKET).list(`${it.id}/${sub}`, { limit: 1000 });
        if (data?.length) await sb.storage.from(MEDIA_BUCKET).remove(data.map((f) => `${it.id}/${sub}/${f.name}`));
      }
    }
    const { error } = await sb.rpc("moderate_page", { p_birthday_id: it.id, p_action: action, p_note: note.trim() });
    setBusy(null);
    if (error) setErr(error.message); else await reload();
  };
  return (
    <li className="adm-report">
      <div className="adm-report-main">
        <p className="adm-report-title">
          <b>{it.name}</b>
          {review ? <span className="adm-pill review">Owner asked for review</span> : top && <span className={`adm-pill ${top}`}>{REASON[top]}</span>}
          {it.reports.length > 0 && <span className="adm-pill n">{it.reports.length} report{it.reports.length === 1 ? "" : "s"}</span>}
          {it.moderation === "hidden" && <span className="adm-pill hid">Hidden</span>}
        </p>
        <p className="adm-report-meta"><code>/b/{it.slug}</code> · {review ? "review asked" : "first reported"} {ago(it.first_at)}{it.owner && <> · owner {it.owner}</>}</p>
        {review && it.moderation_note && <p className="adm-quote">Your earlier note: “{it.moderation_note}”</p>}
        {it.reports.filter((r) => r.note || r.email).slice(0, 5).map((r, i) => (
          <p key={i} className="adm-quote">{r.note ? `“${r.note}”` : <i>No note</i>}{r.email && <> · <a href={`mailto:${r.email}`}>{r.email}</a></>} <small>{ago(r.at)}</small></p>
        ))}
        <label className="adm-note">Note to the owner (optional)
          <input maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please remove the third photo in the slideshow." />
        </label>
        {err && <p className="errors" role="alert">{err}</p>}
      </div>
      <div className="adm-report-actions">
        <Link className="add-btn" href={`/b/${it.slug}`}>Open &amp; edit</Link>
        {review ? (
          <>
            <button type="button" className="ghost-sm" disabled={!!busy} onClick={() => act("restore")}>{busy === "restore" ? "…" : "Make visible again"}</button>
            <button type="button" className="ghost-sm" disabled={!!busy} onClick={() => act("keep_hidden")}>{busy === "keep_hidden" ? "…" : "Keep hidden"}</button>
          </>
        ) : (
          <>
            {it.moderation === "hidden"
              ? <button type="button" className="ghost-sm" disabled={!!busy} onClick={() => act("restore")}>{busy === "restore" ? "…" : "Make visible again"}</button>
              : <button type="button" className="ghost-sm" disabled={!!busy} onClick={() => act("hide")}>{busy === "hide" ? "Hiding…" : "Hide page"}</button>}
            <button type="button" className="link-ok" disabled={!!busy} onClick={() => act("dismiss")}>{busy === "dismiss" ? "…" : "Dismiss"}</button>
          </>
        )}
        <button type="button" className="link-del" disabled={!!busy} onClick={() => act("delete")}>{busy === "delete" ? "Deleting…" : "Delete page"}</button>
      </div>
    </li>
  );
}

const VIA: Record<string, string> = { google: "Google sign-in", email: "Email sign-in" };

/** Every account with every one of its pages, as one-way codes. */
/** Daily active users (#86): account users and guests per day, stacked. Admins get counts only. */
function DailyActive() {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [rows, setRows] = useState<{ t: string; accounts: number; guests: number }[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    supabase().rpc("admin_daily_active", { p_days: days }).then(({ data, error }) => { if (error) setErr(error.message); else { setErr(null); setRows(data ?? []); } });
  }, [days]);
  const today = rows?.[rows.length - 1];
  const avg = (k: "accounts" | "guests") => rows && rows.length ? Math.round(rows.reduce((n, r) => n + r[k], 0) / rows.length) : 0;
  return (
    <section className="adm-card adm-dau">
      <header className="adm-row-head">
        <div><h3>Daily active users{" "}
          <InfoTip label="Daily active users">
            <b>Account users:</b> signed in and used the app that day.<br />
            <b>Guests:</b> opened a birthday page without signing in, counted once a day by a one-way browser code.<br />
            No names, emails or IP addresses are kept.
          </InfoTip></h3>
          <p>{today ? <>Today <b>{fmt(today.accounts)}</b> account users, <b>{fmt(today.guests)}</b> guests</> : null}{rows ? <> · average <b>{fmt(avg("accounts") + avg("guests"))}</b> a day</> : null}</p></div>
        <div className="adm-range sm" role="group" aria-label="Time range">
          {([7, 30, 90] as const).map((d) => <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>{d} days</button>)}
        </div>
      </header>
      {err ? <p className="errors" role="alert">{err}</p> : !rows ? <p className="adm-hint">Loading…</p> : (
        <StackedBarChart key={days} unit="day" noun={["person", "people"]}
          parts={[{ name: "Account users", color: C.free }, { name: "Guests", color: C.guests }]}
          data={rows.map((r) => ({ t: r.t, v: [r.accounts, r.guests] }))} />
      )}
    </section>
  );
}

function Accounts() {
  const [list, setList] = useState<Account[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState<"all" | "free" | "paid">("all");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [allOpen, setAllOpen] = useState(true);
  useEffect(() => {
    supabase().rpc("admin_accounts").then(({ data, error }) => { if (error) setErr(error.message); else setList(data ?? []); });
  }, []);
  if (err) return <p className="errors" role="alert">{err}</p>;
  if (!list) return <p className="adm-hint">Loading…</p>;
  const term = q.trim().toLowerCase();
  const shown = list.filter((a) => (plan === "all" || a.plan === plan)
    && (!term || a.code.includes(term) || a.pages.some((p) => p.code.includes(term))));
  const pages = list.reduce((n, a) => n + a.pages.length, 0);
  const live = list.reduce((n, a) => n + a.pages.filter((p) => p.phase !== "memories" && !p.hidden).length, 0);
  const isOpen = (c: string) => open[c] ?? allOpen;
  return (
    <>
      <Pinned>
        <Tile label="Accounts" value={fmt(list.filter((a) => a.code !== "no_account").length)} sub={<><b>{fmt(list.filter((a) => a.plan === "free" && a.code !== "no_account").length)}</b> free · <b>{fmt(list.filter((a) => a.plan === "paid").length)}</b> paid</>} color={C.free} />
        <Tile label="Pages" value={fmt(pages)} sub={`${fmt(live)} live now`} color={C.pages} />
        <Tile label="Accounts with pages" value={fmt(list.filter((a) => a.pages.length && a.code !== "no_account").length)} sub={`${fmt(list.filter((a) => !a.pages.length).length)} haven’t made a page yet`} />
        <Tile label="Verified" value={fmt(list.filter((a) => a.verified).length)} sub={`${fmt(list.filter((a) => a.via === "google").length)} with Google`} />
      </Pinned>
      <DailyActive />
      <section className="adm-card">
        <header className="adm-row-head">
          <h3>All accounts <em className="adm-total">{fmt(shown.length)}</em> <InfoTip label="All accounts">Accounts and pages are one-way codes: no emails, names or links. Newest accounts first.</InfoTip></h3>
          <div className="adm-acc-tools">
            <input type="search" className="adm-search" placeholder="Find ac_… or pg_…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find an account or page code" />
            <div className="adm-range sm" role="group" aria-label="Plan">
              {(["all", "free", "paid"] as const).map((p) => <button key={p} type="button" aria-pressed={plan === p} onClick={() => setPlan(p)}>{p === "all" ? "All" : p === "free" ? "Free" : "Paid"}</button>)}
            </div>
            <button type="button" className="ghost-sm adm-toggle" onClick={() => { setAllOpen(!allOpen); setOpen({}); }}>{allOpen ? "Collapse all" : "Expand all"}</button>
          </div>
        </header>
        {shown.length === 0 ? <p className="adm-hint">No accounts match.</p> : (
          <ul className="adm-accounts">
            {shown.map((a) => (
              <li key={a.code} className="adm-account">
                <button type="button" className="adm-acc-head" aria-expanded={isOpen(a.code)} onClick={() => setOpen({ ...open, [a.code]: !isOpen(a.code) })}>
                  <span className="adm-acc-id">
                    <code>{a.code === "no_account" ? "Pages without an account" : a.code}</code>
                    {a.code !== "no_account" && <Plan p={a.plan} />}
                    {a.admin && <span className="adm-pill n">Admin</span>}
                    {a.code !== "no_account" && !a.verified && <span className="adm-pill hid">Not verified</span>}
                  </span>
                  <span className="adm-acc-meta">
                    {a.code !== "no_account" && <>{VIA[a.via] ?? a.via} · joined {a.joined ? day(a.joined) : "–"}{a.last_seen ? ` · last seen ${ago(a.last_seen)}` : ""} · </>}
                    <b>{a.pages.length}</b> page{a.pages.length === 1 ? "" : "s"}
                  </span>
                  <i aria-hidden>{isOpen(a.code) ? "▾" : "▸"}</i>
                </button>
                {isOpen(a.code) && (a.pages.length
                  ? <RowsTable rows={a.pages.map((p) => ({ ...p, plan: a.plan }))} cols={["created", "phase", "theme", "reports"]} empty="" />
                  : <p className="adm-hint adm-nopages">No pages yet.</p>)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
