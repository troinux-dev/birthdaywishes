"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./icons";

export type MenuItem = {
  key: string;
  label: string;
  icon: string;
  /** Go somewhere… */
  href?: string;
  /** …or do something (open a pop-up, a sub-menu). */
  onSelect?: () => void;
  /** Coral count (Alerts). */
  badge?: number;
};

const H = 68;          // bar height
const NOTCH_HALF = 36; // the notch is 72 px wide…
const NOTCH_DEPTH = 39; // …and 39 px deep, so the 32 px circle sits inside the bar

/**
 * The v0.17.0 floating menu: five equal tabs on a rounded bar that floats above the page.
 * The selected tab sits in a notch cut into the bar's top edge, its icon popping into a purple circle.
 * Used by the dashboard (Home, Calendar, New event, Alerts, Account) and by an owner on their page.
 */
export default function NotchMenu({ items, active, label, className = "", children }: {
  items: MenuItem[];
  active: string | null;
  label: string;
  className?: string;
  /** A sub-menu or panel that opens above the bar. */
  children?: React.ReactNode;
}) {
  const navRef = useRef<HTMLElement>(null);
  const [w, setW] = useState(366);
  const maskId = useId().replace(/:/g, "");

  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 366));
    ro.observe(el);
    setW(el.clientWidth || 366);
    return () => ro.disconnect();
  }, []);

  const edge = Math.min(58, w * 0.16);
  const xs = items.map((_, i) => edge + (i * (w - 2 * edge)) / Math.max(1, items.length - 1));
  const ai = items.findIndex((it) => it.key === active);
  const cx = ai >= 0 ? xs[ai] : -999;
  const r = w >= 500 ? H / 2 : 22;
  const notch = `M${cx - NOTCH_HALF} -1 C${cx - NOTCH_HALF * 0.55} -1 ${cx - NOTCH_HALF * 0.5} ${NOTCH_DEPTH} ${cx} ${NOTCH_DEPTH} C${cx + NOTCH_HALF * 0.5} ${NOTCH_DEPTH} ${cx + NOTCH_HALF * 0.55} -1 ${cx + NOTCH_HALF} -1 Z`;

  return (
    <nav ref={navRef} className={`nm ${className}`} aria-label={label} style={{ height: H }}>
      {children}
      <svg className="nm-bar" width={w} height={H} aria-hidden focusable="false">
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={-20} y={-20} width={w + 40} height={H + 40}>
            <rect x={-20} y={-20} width={w + 40} height={H + 40} fill="#fff" />
            {ai >= 0 && <path d={notch} fill="#000" />}
          </mask>
        </defs>
        <rect x={0.5} y={0.5} width={w - 1} height={H - 1} rx={r} className="nm-fill" mask={`url(#${maskId})`} />
        {ai >= 0 && <path d={notch.replace(" Z", "")} className="nm-rim" />}
      </svg>
      {items.map((it, i) => {
        const on = i === ai;
        const body = (
          <>
            <span className="nm-ico">
              <Icon name={it.icon} />
              {!!it.badge && <em className="nm-badge" aria-hidden>{it.badge > 9 ? "9+" : it.badge}</em>}
            </span>
            <span className="nm-lbl">{it.label}</span>
          </>
        );
        const style = { left: xs[i] } as React.CSSProperties;
        const aria = { "aria-current": on ? ("page" as const) : undefined, "aria-label": it.badge ? `${it.label}, ${it.badge} new` : it.label };
        return it.href && !it.onSelect ? (
          <Link key={it.key} href={it.href} className={`nm-tab ${on ? "on" : ""}`} style={style} {...aria}>{body}</Link>
        ) : (
          <button key={it.key} type="button" className={`nm-tab ${on ? "on" : ""}`} style={style} onClick={it.onSelect} {...aria}>{body}</button>
        );
      })}
      {ai >= 0 && (
        <span key={items[ai].key} className="nm-pop" style={{ left: cx }} aria-hidden>
          <Icon name={items[ai].icon} size={18} stroke={2.2} />
          {!!items[ai].badge && <em className="nm-badge">{items[ai].badge! > 9 ? "9+" : items[ai].badge}</em>}
        </span>
      )}
    </nav>
  );
}

/** A small menu that opens above the bar (Live, Customize, More). Closes on Escape or a tap outside. */
export function SubMenu({ label, index, count = 5, onClose, children, wide = false }: {
  label: string; index: number; count?: number; onClose: () => void; children: React.ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (ref.current && !ref.current.contains(t) && !t.closest(".nm-tab")) onClose();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", down);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("pointerdown", down); };
  }, [onClose]);
  useEffect(() => { ref.current?.querySelector<HTMLElement>("button, a")?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={ref} className={`nm-sub ${wide ? "wide" : ""}`} role="menu" aria-label={label}
      style={wide ? undefined : { left: `clamp(6px, calc(58px + ${index} * (100% - 116px) / ${count - 1} - 118px), calc(100% - 242px))` }}>
      {children}
    </div>
  );
}

export function SubItem({ icon, label, note, current, onClick, href, danger }: {
  icon: string; label: string; note?: string; current?: boolean; onClick?: () => void; href?: string; danger?: boolean;
}) {
  const inner = (
    <>
      <span className="nm-sub-ico"><Icon name={icon} size={18} stroke={2} /></span>
      <span className="nm-sub-txt"><b>{label}</b>{note && <small>{note}</small>}</span>
      {current ? <em className="nm-sub-now">Now</em> : <Icon name="chevron" size={14} stroke={2.4} className="nm-sub-chev" />}
    </>
  );
  const cls = `nm-sub-item ${current ? "current" : ""} ${danger ? "danger" : ""}`;
  return href
    ? <a role="menuitem" className={cls} href={href} onClick={onClick}>{inner}</a>
    : <button type="button" role="menuitem" className={cls} aria-current={current || undefined} onClick={onClick}>{inner}</button>;
}
