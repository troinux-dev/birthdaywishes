"use client";

import { useEffect, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { REACTIONS, type ReactionKind, type Wish } from "@/lib/types";

// The one reaction this browser gave each wish, so it can be moved or taken back.
const KEY = "bw:reaction";
type Mine = Record<string, ReactionKind>;
const load = (): Mine => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const save = (m: Mine) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private mode */ } };

type Burst = { id: number; emoji: string; x: number };

/**
 * ❤️ 🥂 🥳 👏 under a wish. Each visitor picks at most one: tapping another emoji
 * moves their reaction, tapping the same one removes it. Counts update live on every screen.
 */
export default function ReactionBar({ wish, onReact }: { wish: Wish; onReact?: () => void }) {
  const { reactToWish } = useBirthday();
  const [mine, setMine] = useState<ReactionKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(() => { setMine(load()[wish.id] ?? null); }, [wish.id]);

  const tap = async (kind: ReactionKind, emoji: string, el: HTMLElement) => {
    if (busy) return;
    const previous = mine; // may be a kind from an older emoji set; it is still removed correctly
    const next = previous === kind ? null : kind;
    setMine(next);
    if (next) {
      const id = Date.now() + Math.random();
      const x = el.offsetLeft + el.offsetWidth / 2;
      setBursts((b) => [...b, { id, emoji, x }]);
      setTimeout(() => setBursts((b) => b.filter((p) => p.id !== id)), 1100);
    }
    onReact?.();
    setBusy(true);
    const ok = await reactToWish(wish.id, next, previous);
    setBusy(false);
    if (!ok) { setMine(previous); return; }
    const all = load();
    if (next) all[wish.id] = next; else delete all[wish.id];
    save(all);
  };

  return (
    <div className="reactions" role="radiogroup" aria-label="React to this wish (pick one)">
      {REACTIONS.map((r) => {
        const count = wish.reactions[r.kind] ?? 0;
        const on = mine === r.kind;
        return (
          <button
            key={r.kind}
            type="button"
            role="radio"
            className={`reaction ${on ? "on" : ""}`}
            aria-checked={on}
            aria-label={`${r.label}: ${count}`}
            title={on ? "Tap again to remove your reaction" : r.label}
            onClick={(e) => tap(r.kind, r.emoji, e.currentTarget)}
          >
            <span className="reaction-emoji" aria-hidden>{r.emoji}</span>
            <span className="reaction-count">{count}</span>
          </button>
        );
      })}
      {bursts.map((b) => (
        <span key={b.id} className="reaction-burst" style={{ left: b.x }} aria-hidden>{b.emoji}</span>
      ))}
    </div>
  );
}
