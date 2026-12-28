"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import { NewPasswordForm, SignInForm, useAuth } from "@/components/AuthProvider";
import { blockedProdDatabase, isConfigured, MEDIA_BUCKET, supabase } from "@/lib/supabase";
import { ageOn } from "@/lib/types";
import { shortDate, type Phase } from "@/lib/time";
import { shareUrl, TRANSFER_KEY } from "@/lib/links";
import { themeById } from "@/lib/themes";
import { BRAND } from "@/lib/brand";
import LogoMark from "@/components/LogoMark";
import ShareSheet from "@/components/ShareSheet";
import { ViewsRow } from "@/components/app/Views";
import AppShell from "@/components/app/AppShell";
import { Icon } from "@/components/app/icons";
import { pageStatus, span, useMyPages, type PageRow, type Transfer } from "@/components/app/data";
import { HomeExtras, useWeekDots } from "@/components/app/HomeExtras";
import { DraftScreen, useDraftResume } from "@/components/app/Draft";

export default function Home() {
  const { session, authReady, recovery } = useAuth();
  const [welcome, setWelcome] = useState(false);
  const router = useRouter();
  useEffect(() => {
    // Back from the verification link: say so once, then tidy the address bar.
    const q = new URLSearchParams(window.location.search);
    if (q.has("welcome")) { setWelcome(true); window.history.replaceState(null, "", window.location.pathname); }
  }, []);
  // Signed in after being sent here from another screen: go back there.
  useEffect(() => {
    if (!session || recovery) return;
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) { router.replace(next); return; }
    // Opened a transfer link, then signed up: take them back to it (for up to a day).
    try {
      const t = JSON.parse(localStorage.getItem(TRANSFER_KEY) ?? "null") as { token?: string; at?: number } | null;
      if (t?.token && /^[0-9a-f]{64}$/.test(t.token) && Date.now() - (t.at ?? 0) < 86400_000) router.replace(`/t/${t.token}`);
      else localStorage.removeItem(TRANSFER_KEY);
    } catch { /* private mode */ }
  }, [session, recovery, router]);

  const [start, setStart] = useState(false);
  useEffect(() => { setStart(new URLSearchParams(window.location.search).has("start")); }, []);
  const resuming = useDraftResume();

  const branded = isConfigured && authReady && (!session || recovery);
  // From "Start your own Wish Well": try it first, sign up to keep it.
  if (branded && start && !recovery) return <DraftScreen />;
  if (branded) {
    return (
      <main className="auth-brand">
        <div className="ab-glow" aria-hidden />
        <div className="ab-scroll">
          <div className="ab-grid">
            <section className="ab-intro">
              <p className="ab-logo"><LogoMark size={56} animate /><span>{BRAND.name}</span></p>
              <h1>Make someone’s <span>whole day.</span></h1>
              <p className="ab-sub">Birthday pages that friends and family fill with wishes, photos and videos. Wishes stay sealed until the big day.</p>
              <ul className="ab-points">
                <li><i className="c-purple" />Sealed wishes, revealed on the day</li>
                <li><i className="c-gold" />A countdown, then a 48-hour celebration</li>
                <li><i className="c-blue" />Guests join with a link, no account needed</li>
              </ul>
            </section>
            <section className="ab-card">
              {recovery && session ? (
                <><h2>Choose a new password</h2><NewPasswordForm /></>
              ) : (
                <SignInForm heading verified={welcome} initial={welcome ? "signin" : "create"} />
              )}
            </section>
          </div>
          <footer className="site-foot">
            <span>© {new Date().getFullYear()} {BRAND.name}</span>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </footer>
        </div>
      </main>
    );
  }
  if (!isConfigured) {
    return (
      <main className="auth-brand"><div className="ab-scroll"><div className="ab-grid"><section className="ab-card">
        <p className="hint">{blockedProdDatabase
          ? "This dev build isn’t connected to its own database yet, so it won’t use production’s. Set the dev Supabase settings in Vercel (docs/process/environments.md) and redeploy."
          : "Supabase isn’t configured. Set the env vars and rebuild."}</p>
      </section></div></div></main>
    );
  }
  if (!authReady || !session) return <main className="app" />;
  if (resuming) return <main className="app"><p className="draft-saving">Saving your draft as a real page…</p></main>;
  return <HomeScreen welcome={welcome} />;
}

type Tab = "events" | "memories";

function HomeScreen({ welcome }: { welcome: boolean }) {
  const { session, isAdmin } = useAuth();
  const { pages, notices, setNotices, reload, error, transfers } = useMyPages();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("events");
  const [q, setQ] = useState("");
  const [sharing, setSharing] = useState<{ p: PageRow; phase: Phase } | null>(null);
  const [queue, setQueue] = useState(0);
  const now = Date.now();
  const name = (session?.user.user_metadata?.full_name as string | undefined)?.split(" ")[0] ?? "";

  // New accounts start on New event (returning users land here, on Home).
  useEffect(() => {
    // Once per visit, so Home stays reachable from the menu.
    if (pages && pages.length === 0 && !sessionStorage.getItem("ww:sent-new")) {
      sessionStorage.setItem("ww:sent-new", "1");
      router.replace("/new");
    }
  }, [pages, router]);
  useEffect(() => {
    if (!isAdmin) return;
    supabase().rpc("admin_reports").then(({ data }) => setQueue(Array.isArray(data) ? data.length : 0));
  }, [isAdmin]);

  const [month, setMonth] = useState<string>("all");
  const rows = useMemo(() => (pages ?? []).map((p) => ({ p, st: pageStatus(p, now) })), [pages, now]);
  const events = rows.filter((r) => r.st.phase !== "memories")
    .sort((a, b) => (a.st.phase === b.st.phase ? a.st.revealAt - b.st.revealAt : a.st.phase === "celebration" ? -1 : 1));
  const memories = rows.filter((r) => r.st.phase === "memories").sort((a, b) => b.st.revealAt - a.st.revealAt);
  const hasMemories = memories.length > 0;
  const shownTab: Tab = hasMemories ? tab : "events";
  const query = q.trim().toLowerCase();
  const matches = ({ p }: { p: PageRow }) => !query || `${p.firstName} ${p.lastName}`.toLowerCase().includes(query);
  // Memories (board 28): one filter per calendar month, gathering that month from every year;
  // most recent month first (counting back from this month), then A–Z by name; search narrows it further.
  const thisMonth = new Date(now).getMonth() + 1;
  const back = (mm: string) => (thisMonth - Number(mm) + 12) % 12;
  const monthCounts = new Map<string, number>();
  memories.forEach(({ p }) => { const k = p.celebrateOn.slice(5, 7); monthCounts.set(k, (monthCounts.get(k) ?? 0) + 1); });
  const months = [...monthCounts.entries()].sort((a, b) => back(a[0]) - back(b[0]));
  const shownMonth = month !== "all" && months.some(([k]) => k === month) ? month : "all";
  const byName = (a: { p: PageRow }, b: { p: PageRow }) => `${a.p.firstName} ${a.p.lastName}`.localeCompare(`${b.p.firstName} ${b.p.lastName}`);
  const memoryList = memories.filter(matches).filter(({ p }) => shownMonth === "all" || p.celebrateOn.slice(5, 7) === shownMonth)
    .sort((a, b) => { const ma = a.p.celebrateOn.slice(5, 7), mb = b.p.celebrateOn.slice(5, 7); return ma === mb ? byName(a, b) : back(ma) - back(mb); });
  const list = shownTab === "events" ? events.filter(matches) : memoryList;
  const dots = useWeekDots(pages ?? []);

  return (
    <AppShell
      tab="home"
      title={
        <div className="home-tabs" role="tablist" aria-label="Your events">
          <button type="button" role="tab" aria-selected={shownTab === "events"} onClick={() => setTab("events")}>Events</button>
          {hasMemories && <button type="button" role="tab" aria-selected={shownTab === "memories"} onClick={() => setTab("memories")}>Memories</button>}
        </div>
      }
      aside={
        <label className="home-search">
          <Icon name="search" size={18} />
          <input type="search" placeholder={shownTab === "memories" ? "Search memories by name" : "Find a birthday"} value={q} onChange={(e) => setQ(e.target.value)} aria-label={shownTab === "memories" ? "Search memories by name" : "Find a birthday"} />
        </label>
      }
    >
      {welcome && (
        <p className="welcome-banner" role="status">
          <Icon name="check" size={18} stroke={2.4} />
          <span><strong>Email verified. Welcome{name ? `, ${name}` : ""}!</strong> Let’s make your first birthday page.</span>
        </p>
      )}
      {isAdmin && (
        <Link href={queue ? "/admin?tab=reports" : "/admin"} className="home-admin">
          <Icon name="shield" size={18} />
          <span><b>Admin</b>{queue ? <em className="adm-count">{queue} to review</em> : null}<small>Analytics, accounts, finance and reported pages</small></span>
          <Icon name="chevron" size={16} />
        </Link>
      )}
      {notices.map((n) => (
        <div key={n.id} className={`owner-notice ${n.tone}`} role="status">
          <div><b>{n.title}</b><p>{n.body}</p></div>
          <button type="button" className="ghost-sm" onClick={async () => {
            await supabase().rpc("dismiss_notice", { p_id: n.id });
            setNotices((all) => all.filter((x) => x.id !== n.id));
          }}>OK</button>
        </div>
      ))}
      {shownTab === "events" ? (
        <>
          <WeekStrip dots={dots} />
          <HomeExtras pages={pages ?? []} />
        </>
      ) : (
        <MonthFilter months={months} value={shownMonth} total={memories.length} onChange={setMonth} />
      )}
      {error && <p className="errors">{error}</p>}
      {shownTab === "events" && transfers.filter((t) => t.status === "accepted" && !t.keep_copy).map((t) => (
        <TransferredCard key={t.id} t={t} onDone={reload} />
      ))}
      {pages === null ? <p className="hint">Loading…</p> : (
        <ul className="ev-grid">
          {list.map(({ p, st }, i) => {
            const m = p.celebrateOn.slice(5, 7);
            const heading = shownTab === "memories" && (i === 0 || list[i - 1].p.celebrateOn.slice(5, 7) !== m);
            const n = list.filter((x) => x.p.celebrateOn.slice(5, 7) === m).length;
            return (
              <Fragment key={p.id}>
                {heading && <li className="ev-month" role="presentation"><h2>{monthName(m)} · all years</h2><span>{n} {n === 1 ? "memory" : "memories"} · A–Z</span></li>}
                {p.viewOnly
                  ? <ViewOnlyCard p={p} phase={st.phase} undo={transfers.find((t) => t.birthday_id === p.id && t.status === "accepted")} onChanged={reload} />
                  : <EventCard p={p} phase={st.phase} revealAt={st.revealAt} closesAt={st.closesAt} now={now}
                      pending={transfers.find((t) => t.birthday_id === p.id && t.status === "pending")}
                      onShare={() => setSharing({ p, phase: st.phase })} onChanged={reload} />}
              </Fragment>
            );
          })}
          {list.length === 0 && (
            <li className="ev-empty">
              {query ? <>No birthday matches “{q}”.</> : shownTab === "events" ? <>No upcoming events. Make one for someone special.</> : <>No memories yet.</>}
            </li>
          )}
          {shownTab === "events" && !query && (
            <li className="ev-new"><Link href="/new"><Icon name="plus" size={20} />New event</Link></li>
          )}
        </ul>
      )}
      {sharing && <ShareSheet name={sharing.p.firstName} url={shareUrl(sharing.p.slug)} slug={sharing.p.slug} phase={sharing.phase} onClose={() => setSharing(null)} />}
    </AppShell>
  );
}

/** "12" → "December". */
function monthName(mm: string) {
  return new Date(2000, Number(mm) - 1, 1).toLocaleDateString(undefined, { month: "long" });
}

/** Memories tab: pick a month, from every year (board 28). Replaces the week strip there. */
function MonthFilter({ months, value, total, onChange }: { months: [string, number][]; value: string; total: number; onChange: (v: string) => void }) {
  if (months.length < 2) return null; // one month: nothing to choose
  return (
    <div className="mf" role="tablist" aria-label="Filter memories by month">
      <button type="button" role="tab" aria-selected={value === "all"} className={value === "all" ? "on" : ""} onClick={() => onChange("all")}>All <small>{total}</small></button>
      {months.map(([k, n]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} className={value === k ? "on" : ""} onClick={() => onChange(k)}>
          {monthName(k)} <small>{n}</small>
        </button>
      ))}
    </div>
  );
}

function WeekStrip({ dots }: { dots: Record<string, ("page" | "saved")[]> }) {
  const days = useMemo(() => {
    const out: { iso: string; d: number; today: boolean; wknd: boolean }[] = [];
    const base = new Date();
    for (let i = -2; i <= 4; i++) {
      const x = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      const iso = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
      out.push({ iso, d: x.getDate(), today: i === 0, wknd: x.getDay() === 0 || x.getDay() === 6 });
    }
    return out;
  }, []);
  return (
    <ol className="week" aria-label="This week">
      {days.map((x) => (
        <li key={x.iso} className={`${x.today ? "today" : ""} ${x.wknd ? "wknd" : ""}`}>
          <b>{x.d}</b>
          <span className="week-dots">{(dots[x.iso.slice(5)] ?? []).slice(0, 3).map((k, i) => <i key={i} className={k} />)}</span>
        </li>
      ))}
    </ol>
  );
}

function EventCard({ p, phase, revealAt, closesAt, now, pending, onShare, onChanged }: {
  p: PageRow; phase: Phase; revealAt: number; closesAt: number; now: number; pending?: Transfer; onShare: () => void; onChanged: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const theme = themeById(p.theme);
  const age = ageOn(p.birthDate, p.celebrateOn);
  const url = shareUrl(p.slug);
  const created = Date.parse(p.createdAt) || now - 86400_000;
  const progress = phase === "countdown" ? (now - created) / Math.max(1, revealAt - created) : phase === "celebration" ? (now - revealAt) / (closesAt - revealAt) : 1;
  const when = phase === "celebration" ? `TODAY · ${span(closesAt - now)} left` : phase === "countdown" ? `${shortDate(p.celebrateOn)} · in ${span(revealAt - now)}` : `${shortDate(p.celebrateOn)} ${p.celebrateOn.slice(0, 4)} · turned ${age}`;
  const chip = phase === "celebration" ? "Celebrating" : phase === "countdown" ? "Countdown" : "Memories";

  const remove = async () => {
    setMenu(false);
    if (!confirm(`Delete ${p.firstName}'s page with all its messages, photos and videos?`)) return;
    const sb = supabase();
    for (const sub of ["images", "videos"]) {
      const { data } = await sb.storage.from(MEDIA_BUCKET).list(`${p.id}/${sub}`, { limit: 1000 });
      if (data?.length) await sb.storage.from(MEDIA_BUCKET).remove(data.map((f) => `${p.id}/${sub}/${f.name}`));
    }
    const { error } = await sb.from("birthdays").delete().eq("id", p.id);
    if (error) alert(error.message); else onChanged();
  };

  return (
    <li className={`ev-card ph-${phase}`}>
      <Link href={`/b/${p.slug}`} className="ev-main" aria-label={`Open ${p.firstName}'s page`}>
        <span className="ev-head">
          <span className="ev-name"><b>{p.firstName}</b>{p.lastName && <> {p.lastName}</>}</span>
          <span className="ev-theme" title={`Theme: ${theme.name}`}>
            <i aria-hidden style={{ background: `linear-gradient(135deg, ${theme.swatch[0]} 50%, ${theme.swatch[1] ?? theme.swatch[0]} 50%)` }} />
            <span className="vh">Theme: </span>{theme.name}
          </span>
        </span>
        <span className="ev-row">
          <em className={`ev-chip ${phase}`}>{chip}</em>
          <span className="ev-when">{when}</span>
        </span>
        <span className="ev-bar" aria-hidden><i style={{ width: `${Math.round(Math.min(1, Math.max(0.03, progress)) * 100)}%` }} /></span>
      </Link>
      <span className="ev-count">
        <small>WISHES</small>
        <b>{p.wishCount}</b>
        <small>{phase === "countdown" ? "SEALED" : "WISHES"}</small>
      </span>
      <div className="ev-more">
        <button type="button" className="ev-more-btn" aria-label={`More for ${p.firstName}`} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <Icon name="more" size={20} />
        </button>
        {menu && (
          <div className="ev-menu" role="menu" onMouseLeave={() => setMenu(false)}>
            <button role="menuitem" onClick={() => { setMenu(false); onShare(); }}><Icon name="share" size={16} />Invite</button>
            <button role="menuitem" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => { setCopied(false); setMenu(false); }, 900); }}>
              <Icon name="link" size={16} />{copied ? "Copied" : "Copy link"}
            </button>
            <Link role="menuitem" href={`/b/${p.slug}`}><Icon name="sliders" size={16} />Open &amp; customize</Link>
            <button role="menuitem" className="danger" onClick={remove}><Icon name="trash" size={16} />Delete page</button>
          </div>
        )}
      </div>
      {p.moderation !== "hidden" && <ViewsRow p={p} onInvite={onShare} />}
      {pending && (
        <p className="tr-row">
          <Icon name="transfer" size={17} />
          <span>Transfer to <b>{pending.to_email}</b> · waiting · {span(Date.parse(pending.expires_at) - now)} left</span>
          <button type="button" onClick={async () => { await supabase().rpc("cancel_page_transfer", { p_birthday_id: p.id }); onChanged(); }}>Cancel</button>
        </p>
      )}
      {p.moderation === "hidden" && <HiddenNotice p={p} onDone={onChanged} />}
    </li>
  );
}

/** Undo a transfer within 24 hours (board 29). */
function UndoRow({ t, onDone }: { t: Transfer; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <p className="tr-row">
        <Icon name="transfer" size={17} />
        <span>Undo transfer · <b>{span(Date.parse(t.undo_until ?? "") - Date.now())} left</b></span>
        <button type="button" disabled={busy} onClick={async () => {
          if (!confirm(`Take ${t.first_name}’s page back? ${t.to_email} will keep it view only.`)) return;
          setBusy(true); setErr(null);
          const { error } = await supabase().rpc("undo_page_transfer", { p_transfer_id: t.id });
          setBusy(false);
          if (error) setErr(error.message); else onDone();
        }}>{busy ? "Undoing…" : "Undo"}</button>
      </p>
      {err && <p className="errors">{err}</p>}
    </>
  );
}

/** A page you gave away and kept to watch: opens like a guest, nothing to manage. */
function ViewOnlyCard({ p, phase, undo, onChanged }: { p: PageRow; phase: Phase; undo?: Transfer; onChanged: () => void }) {
  const [menu, setMenu] = useState(false);
  const theme = themeById(p.theme);
  const age = ageOn(p.birthDate, p.celebrateOn);
  const when = phase === "memories" ? `${shortDate(p.celebrateOn)} ${p.celebrateOn.slice(0, 4)} · turned ${age}` : shortDate(p.celebrateOn);
  return (
    <li className={`ev-card ph-${phase} view-only`}>
      <Link href={`/b/${p.slug}`} className="ev-main" aria-label={`Open ${p.firstName}'s page, view only`}>
        <span className="ev-head">
          <span className="ev-name"><b>{p.firstName}</b>{p.lastName && <> {p.lastName}</>}</span>
          <span className="ev-theme vo-tag"><Icon name="eye" size={13} />View only</span>
        </span>
        <span className="ev-row">
          <span className="ev-when">{when} · owned by {p.viewOnly}</span>
        </span>
        <span className="vh">Theme: {theme.name}</span>
      </Link>
      <span className="ev-count">
        <small>WISHES</small>
        <b>{p.wishCount}</b>
        <small>{phase === "countdown" ? "SEALED" : "WISHES"}</small>
      </span>
      <div className="ev-more">
        <button type="button" className="ev-more-btn" aria-label={`More for ${p.firstName}`} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
          <Icon name="more" size={20} />
        </button>
        {menu && (
          <div className="ev-menu" role="menu" onMouseLeave={() => setMenu(false)}>
            <Link role="menuitem" href={`/b/${p.slug}`}><Icon name="eye" size={16} />Open, view only</Link>
            <button role="menuitem" className="danger" onClick={async () => {
              setMenu(false);
              if (!confirm(`Remove ${p.firstName}’s page from your account? ${p.viewOnly} still owns it.`)) return;
              await supabase().rpc("leave_view_only", { p_birthday_id: p.id }); onChanged();
            }}><Icon name="trash" size={16} />Remove from my account</button>
          </div>
        )}
      </div>
      {undo && <UndoRow t={undo} onDone={onChanged} />}
    </li>
  );
}

/** Gave a page away without keeping a copy: a small card while the 24-hour undo lasts. */
function TransferredCard({ t, onDone }: { t: Transfer; onDone: () => void }) {
  return (
    <div className="tr-gone" role="status">
      <div className="tr-gone-head"><b>{t.first_name}</b>{t.last_name && <> {t.last_name}</>}<em>Transferred</em></div>
      <p>Now owned by {t.to_email}</p>
      <UndoRow t={t} onDone={onDone} />
    </div>
  );
}

/** Why a page is hidden, and a way to ask for a review once it's fixed. */
function HiddenNotice({ p, onDone }: { p: PageRow; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const reason = { wrong: "wrong or outdated details", inappropriate: "inappropriate content", privacy: "a privacy request" }[p.moderationReason ?? ""] ?? "another reason";
  return (
    <div className="hidden-notice" role="status">
      <p><b>Hidden while we review it.</b> Reported for <b>{reason}</b>.{p.moderationNote && <> Admin note: “{p.moderationNote.replace(/[.\s]+$/, "")}.”</>}{" "}
        {p.reviewRequestedAt ? "You asked for a review; an admin will take a look." : "Fix it, then ask for a review."}</p>
      {!p.reviewRequestedAt && (
        <button type="button" className="ghost-sm" disabled={busy} onClick={async () => {
          setBusy(true); setErr(null);
          const { error } = await supabase().rpc("request_review", { p_birthday_id: p.id });
          setBusy(false);
          if (error) setErr(error.message); else onDone();
        }}>{busy ? "Sending…" : "I’ve fixed it: ask for review"}</button>
      )}
      {err && <p className="errors">{err}</p>}
    </div>
  );
}
