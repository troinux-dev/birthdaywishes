"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "../app/icons";

const DELAY = 6000;
type Note = { id: string; text: string; icon: IconName; undo: () => void };

/**
 * One "Hidden · Undo" / "Deleted · Undo" note at a time (board 27).
 * - `later(id, text, commit)`: hides the item now, really runs `commit` after 6 s unless Undo is tapped.
 *   Leaving the pop-up, or starting another delete, runs a waiting delete straight away.
 * - `done(text, undo)`: the change already happened; Undo reverses it.
 */
export function useUndo() {
  const [note, setNote] = useState<Note | null>(null);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const waiting = useRef<{ id: string; commit: () => Promise<void> | void; timer: ReturnType<typeof setTimeout> } | null>(null);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    const w = waiting.current;
    if (!w) return;
    clearTimeout(w.timer); waiting.current = null;
    void w.commit();
  }, []);

  const show = useCallback((n: Note) => {
    if (clearTimer.current) clearTimeout(clearTimer.current);
    setNote(n);
    clearTimer.current = setTimeout(() => setNote(null), DELAY);
  }, []);

  const later = useCallback((id: string, text: string, commit: () => Promise<void> | void) => {
    flush();
    setPending((p) => new Set(p).add(id));
    const timer = setTimeout(() => {
      waiting.current = null;
      void commit();
    }, DELAY);
    waiting.current = { id, commit, timer };
    show({ id, text, icon: "trash", undo: () => {
      if (waiting.current?.id === id) { clearTimeout(waiting.current.timer); waiting.current = null; }
      setPending((p) => { const n = new Set(p); n.delete(id); return n; });
    } });
  }, [flush, show]);

  const done = useCallback((text: string, undo: () => void, icon: IconName = "eye") => show({ id: text, text, icon, undo }), [show]);

  useEffect(() => () => flush(), [flush]); // leaving the pop-up finishes a waiting delete

  const toast = note ? (
    <div className="undo-note" role="status">
      <Icon name={note.icon} size={18} />
      <span>{note.text}</span>
      <button type="button" onClick={() => { note.undo(); setNote(null); }}>Undo</button>
    </div>
  ) : null;
  return { later, done, pending, toast };
}

/** A small ⋯ menu for one item: Hide / Show, then Delete for good. */
export function ItemMenu({ label, hidden, onHide, onDelete }: { label: string; hidden: boolean; onHide: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggle = () => {
    if (open) { setOpen(false); return; }
    // Fixed to the screen so the pop-up's scroll area can't cut it off; opens upwards near the bottom.
    const r = ref.current!.getBoundingClientRect();
    const h = 112;
    const top = r.bottom + 4 + h > window.innerHeight - 8 ? r.top - 4 - h : r.bottom + 4;
    setPos({ top, right: Math.max(8, window.innerWidth - r.right) });
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { const t = e.target as Node; if (!ref.current?.contains(t) && !menuRef.current?.contains(t)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    const away = () => setOpen(false);
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", esc, true);
    window.addEventListener("resize", away); document.addEventListener("scroll", away, true);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc, true); window.removeEventListener("resize", away); document.removeEventListener("scroll", away, true); };
  }, [open]);
  return (
    <div className="im" ref={ref}>
      <button type="button" className="im-btn" aria-label={`Options for ${label}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
        <Icon name="more" size={18} stroke={2.4} />
      </button>
      {open && createPortal(
        <div className="im-menu" role="menu" ref={menuRef} style={pos ? { top: pos.top, right: pos.right } : undefined}>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onHide(); }}>
            <Icon name={hidden ? "eye" : "eyeOff"} size={18} />{hidden ? "Show on the page" : "Hide from the page"}
          </button>
          <hr />
          <button type="button" role="menuitem" className="danger" onClick={() => { setOpen(false); onDelete(); }}>
            <Icon name="trash" size={18} />Delete for good
          </button>
        </div>,
        document.body,
      )}
    </div>
  );
}

/** All · Shown · Hidden with counts. */
export function ShowFilter({ value, onChange, total, hidden }: { value: "all" | "shown" | "hidden"; onChange: (v: "all" | "shown" | "hidden") => void; total: number; hidden: number }) {
  const opts: ["all" | "shown" | "hidden", string, number][] = [["all", "All", total], ["shown", "Shown", total - hidden], ["hidden", "Hidden", hidden]];
  return (
    <div className="sf" role="tablist" aria-label="Show">
      {opts.map(([v, l, n]) => (
        <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? "on" : ""} onClick={() => onChange(v)}>{l} {n}</button>
      ))}
    </div>
  );
}
