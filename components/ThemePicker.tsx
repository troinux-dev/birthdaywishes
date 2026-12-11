"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  GROUPS, TEAM_PRESETS, groupName, loadThemeFonts, suggestedTagline, themeById, themeVars, withOptions,
  type Theme, type ThemeOptions,
} from "@/lib/themes";

/** The page the preview shows: always the page's own details, whatever theme is previewed. */
export type PreviewDetails = { firstName: string; lastName: string; age: number; tagline: string; dateLabel: string };

type Props = {
  /** "customize": preview, then Use this theme. "create": picking sets the theme of the page being created. */
  mode: "customize" | "create";
  value: string;
  options?: ThemeOptions;
  details: PreviewDetails;
  /** Themes are locked once a page reaches Memories. */
  locked?: boolean;
  /** Open the list straight away (Create: once the name and date are in). */
  autoOpen?: boolean;
  onApply: (id: string, options: ThemeOptions) => void | Promise<string | null>;
  /** Customize only: the theme's suggested tagline, applied only when the admin taps it. */
  onUseTagline?: (tagline: string) => void;
};

export default function ThemePicker({ mode, value, options, details, locked, autoOpen, onApply, onUseTagline }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(value);
  const [hover, setHover] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState<"celebrate" | "countdown">("celebrate");
  const [screen, setScreen] = useState<"tv" | "phone">("tv");
  const [team, setTeam] = useState<ThemeOptions>(options ?? {});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [lastTagline, setLastTagline] = useState<string | null>(null);
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setPending(value); }, [value]);
  useEffect(() => { if (autoOpen && !locked) setOpen(true); }, [autoOpen, locked]);

  const live = themeById(value);
  const shownId = hover ?? pending ?? value;
  const shown = withOptions(themeById(shownId || live.id), shownId === "sports-bar" ? team : null);
  useEffect(() => { loadThemeFonts(shown); }, [shown]);

  const query = q.trim().toLowerCase();
  const groups = useMemo(() => GROUPS.map((g) => ({
    ...g,
    themes: g.themes.filter((t) => !query || `${t.name} ${t.blurb} ${g.name}`.toLowerCase().includes(query)),
  })).filter((g) => g.themes.length), [query]);
  const flat = groups.flatMap((g) => g.themes);

  const pick = (t: Theme) => {
    setPending(t.id); setHover(null); setMsg(null);
    if (mode === "create") { onApply(t.id, t.id === "sports-bar" ? team : {}); setOpen(false); }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); setHover(null); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Enter") return;
    e.preventDefault();
    const cur = flat.findIndex((t) => t.id === (hover ?? pending));
    if (e.key === "Enter") { const t = flat[cur]; if (t) pick(t); return; }
    const next = flat[Math.max(0, Math.min(flat.length - 1, cur + (e.key === "ArrowDown" ? 1 : -1)))];
    if (next) {
      setHover(next.id);
      listRef.current?.querySelector(`[data-id="${next.id}"]`)?.scrollIntoView({ block: "nearest" });
    }
  };

  const pendingTheme = themeById(pending || live.id);
  const changed = mode === "customize" && (pending !== value
    || (pending === "sports-bar" && (team.teamA !== options?.teamA || team.teamB !== options?.teamB)));
  const suggestion = suggestedTagline(shown, details.firstName, details.age);

  const apply = async () => {
    setSaving(true); setMsg(null);
    const err = await onApply(pending, pending === "sports-bar" ? team : {});
    setSaving(false);
    if (err) setMsg(err); else { setOpen(false); setMsg(`${pendingTheme.name} is live. Open screens have switched.`); }
  };

  if (locked) {
    return (
      <div className="tp">
        <div className="tp-trigger is-locked" aria-disabled="true">
          <Swatches t={live} />
          <span className="tp-trigger-text"><b>{live.name}</b><small>{groupName(live.group)}</small></span>
        </div>
        <p className="tp-note locked">Themes are locked in Memories. Photos, videos and wishes can still be edited.</p>
      </div>
    );
  }

  return (
    <div className="tp" onKeyDown={open ? onKey : undefined}>
      <button
        type="button" className={`tp-trigger ${open ? "open" : ""}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        onClick={() => { setOpen(!open); setHover(null); setTimeout(() => searchRef.current?.focus(), 30); }}
      >
        {pending ? <Swatches t={pendingTheme} /> : <span className="tp-sw empty" />}
        <span className="tp-trigger-text">
          <b>{pending ? pendingTheme.name : "Choose a theme"}</b>
          <small>{pending ? groupName(pendingTheme.group) : "44 party themes"}</small>
        </span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
      </button>

      {open && (
        <div className="tp-panel">
          <div className="tp-sheet-head">
            <b>Choose a theme</b>
            <button type="button" className="x" aria-label="Close" onClick={() => { setOpen(false); setHover(null); }}>×</button>
          </div>
          <div className="tp-preview-wrap">
            <div className="tp-toggles">
              <div className="tp-seg" role="group" aria-label="Page to preview">
                <button type="button" aria-pressed={page === "countdown"} onClick={() => setPage("countdown")}>Countdown</button>
                <button type="button" aria-pressed={page === "celebrate"} onClick={() => setPage("celebrate")}>Celebration</button>
              </div>
              <div className="tp-seg" role="group" aria-label="Screen">
                <button type="button" aria-pressed={screen === "tv"} onClick={() => setScreen("tv")}>TV</button>
                <button type="button" aria-pressed={screen === "phone"} onClick={() => setScreen("phone")}>Phone</button>
              </div>
            </div>
            <ThemePreview theme={shown} details={details} page={page} screen={screen} />
            <p className="tp-status">
              {mode === "create" ? <>Previewing <b>{shown.name}</b>. {shown.blurb}.</>
                : shown.id === live.id && !changed ? <>This is the live theme.</>
                : <>Preview only. Guests still see <b>{live.name}</b>; {details.firstName}&rsquo;s details stay as they are.</>}
            </p>
          </div>

          <label className="tp-search">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 44 themes" aria-label="Search themes" />
          </label>
          <div className="tp-list" role="listbox" id={listId} aria-label="Themes" ref={listRef} onMouseLeave={() => setHover(null)}>
            {groups.map((g) => (
              <div key={g.id} role="group" aria-label={g.name}>
                <p className="tp-group">{g.name} · {g.themes.length}</p>
                {g.themes.map((t) => (
                  <button
                    key={t.id} type="button" role="option" data-id={t.id} aria-selected={t.id === pending}
                    className={`tp-opt ${t.id === (hover ?? pending) ? "active" : ""}`}
                    onMouseEnter={() => setHover(t.id)} onFocus={() => setHover(t.id)} onClick={() => pick(t)}
                  >
                    <Swatches t={t} />
                    <span className="tp-opt-text"><b>{t.name}</b><small>{t.fonts}</small></span>
                    {mode === "customize" && t.id === value && <em className="tp-live">Live</em>}
                    {t.id === pending && <svg className="tp-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>}
                  </button>
                ))}
              </div>
            ))}
            {!groups.length && <p className="tp-empty">No theme matches “{q}”.</p>}
          </div>

          {pending === "sports-bar" && (
            <div className="tp-team">
              <p>Team colours</p>
              <div className="tp-team-presets">
                {TEAM_PRESETS.map((p) => (
                  <button key={p.id} type="button" aria-pressed={team.teamA === p.a && team.teamB === p.b} onClick={() => setTeam({ teamA: p.a, teamB: p.b })}>
                    <span style={{ background: p.a }} /><span style={{ background: p.b }} />{p.name}
                  </button>
                ))}
              </div>
              <div className="tp-team-custom">
                <label>Colour 1<input type="color" value={team.teamA ?? "#007A4D"} onChange={(e) => setTeam((s) => ({ teamA: e.target.value, teamB: s.teamB ?? "#FFB612" }))} /></label>
                <label>Colour 2<input type="color" value={team.teamB ?? "#FFB612"} onChange={(e) => setTeam((s) => ({ teamA: s.teamA ?? "#007A4D", teamB: e.target.value }))} /></label>
              </div>
            </div>
          )}

          {mode === "customize" && (
            <div className="tp-actions">
              <button type="button" className="tp-apply" disabled={!changed || saving} onClick={apply}>{saving ? "Saving…" : "Use this theme"}</button>
              <button type="button" className="tp-keep" onClick={() => { setPending(value); setTeam(options ?? {}); setHover(null); setOpen(false); }}>Keep {live.name}</button>
            </div>
          )}
        </div>
      )}

      {msg && <p className="tp-note" role="status">{msg}</p>}
      {mode === "customize" && (
        <>
          <div className="tp-stays">
            <p><b>A theme changes only the look.</b> Switch any time until Memories; open screens update straight away.</p>
            <ul>
              {["Name & surname", "Birth date & age", "Celebration day", "Countdown & time zone", "Tagline", "Photos & videos", "Wishes & reactions", "Page link"].map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
          {onUseTagline && suggestion !== details.tagline && (
            <div className="tp-tagline">
              <p><b>Optional:</b> {shown.name} suggests “{suggestion}”. The page keeps its own tagline unless you use it.</p>
              <button type="button" onClick={() => { setLastTagline(details.tagline); onUseTagline(suggestion); }}>Use this tagline</button>
            </div>
          )}
          {onUseTagline && lastTagline !== null && lastTagline !== details.tagline && (
            <button type="button" className="tp-undo" onClick={() => { onUseTagline(lastTagline); setLastTagline(null); }}>Undo: keep my tagline</button>
          )}
        </>
      )}
    </div>
  );
}

function Swatches({ t }: { t: Theme }) {
  return <span className="tp-sw" aria-hidden>{t.swatch.map((c, i) => <i key={i} style={{ background: c }} />)}</span>;
}

/** A small, faithful preview of the page in a theme (TV 480×270 or phone 248×470, scaled to fit). */
export function ThemePreview({ theme, details, page, screen }: { theme: Theme; details: PreviewDetails; page: "celebrate" | "countdown"; screen: "tv" | "phone" }) {
  const t = theme.t;
  const tv = screen === "tv";
  const W = tv ? 480 : 248, colW = tv ? 300 : 220;
  const k = tv ? 1.08 : 1;
  const width = 0.54 / Math.max(0.3, t.displayScale);
  let hb = t.displaySize * k;
  const oneLine = 14 * width * hb <= colW * 0.98;
  if (!oneLine && tv) hb = t.displaySize * 0.92;
  const script = /Vibes|Satisfy|Parisienne|Sacramento|Pacifico/.test(t.nameFont.family);
  const name = `${details.firstName} ${details.lastName}`.trim();
  const tagline = details.tagline.replaceAll("{age}", String(details.age));
  const style = { ...themeVars(theme), background: t.bg } as React.CSSProperties;
  const H = tv ? 270 : 470;
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(tv ? 0.72 : 0.62);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(tv ? 1.4 : 0.9, el.clientWidth / W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tv, W]);
  const display: React.CSSProperties = {
    fontFamily: t.display.family, fontWeight: t.display.weight as React.CSSProperties["fontWeight"], fontStyle: t.display.style,
    textTransform: t.display.transform as React.CSSProperties["textTransform"], letterSpacing: t.display.spacing,
    color: t.accent, WebkitTextStroke: t.stroke ? `1.2px ${t.stroke.split(" ").pop()}` : undefined, paintOrder: "stroke fill",
    textShadow: t.shadow ? `2px 2px 0 ${t.shadow.split(" ").pop()}` : undefined,
  };
  return (
    <div className={`tpv ${screen}`} ref={box}>
      <div className="tpv-scale" style={{ width: W * scale, height: H * scale }}>
        <div className="tpv-page" style={{ ...style, width: W, height: H, transform: `scale(${scale})` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={tv ? theme.preview.tv : theme.preview.phone} alt="" className="tpv-decor" />
          <div className="tpv-col" style={{ width: colW, left: (W - colW) / 2, top: tv ? 50 : 132, gap: tv ? 6 : 8, fontFamily: t.body, color: t.fg }}>
            <p className="tpv-eyebrow" style={{ color: t.eyebrow }}>{page === "celebrate" ? "Today we celebrate" : "The countdown is on"}</p>
            {page === "celebrate" ? (
              <>
                <h4 style={{ ...display, fontSize: hb }}>{oneLine ? "Happy Birthday" : <>Happy<br />Birthday</>}</h4>
                <p style={{
                  fontFamily: t.nameFont.family, fontWeight: t.nameFont.weight as React.CSSProperties["fontWeight"], fontStyle: t.nameFont.style,
                  textTransform: t.nameFont.transform as React.CSSProperties["textTransform"], letterSpacing: t.nameFont.spacing,
                  color: t.name, fontSize: (script ? 26 : 17) * k, lineHeight: 1.1,
                }}>{name}</p>
                <p className="tpv-tag" style={{ color: t.muted }}>{tagline}</p>
                <span className="tpv-cta" style={{ background: t.ctaBg, color: t.ctaFg, border: t.ctaBorder ? `2px solid ${t.ctaBorder}` : 0 }}>Leave a wish</span>
              </>
            ) : (
              <>
                <h4 style={{ ...display, fontSize: t.displaySize * 0.82 * k }}>{name}</h4>
                <p className="tpv-tag" style={{ color: t.muted }}>turns {details.age} on {details.dateLabel}</p>
                <div className="tpv-tiles">
                  {[["14", "DAYS"], ["06", "HOURS"], ["22", "MIN"]].map(([n, l]) => (
                    <span key={l} style={{ background: `color-mix(in srgb, ${t.fg} 10%, transparent)`, borderColor: `color-mix(in srgb, ${t.fg} 22%, transparent)` }}>
                      <b style={{ fontFamily: t.display.family, color: t.accent }}>{n}</b><small style={{ color: t.muted }}>{l}</small>
                    </span>
                  ))}
                </div>
                <span className="tpv-cta" style={{ background: t.ctaBg, color: t.ctaFg, border: t.ctaBorder ? `2px solid ${t.ctaBorder}` : 0 }}>Leave a wish for {details.firstName}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
