"use client";

import { useEffect, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { REACTIONS, type ReactionKind, type Wish } from "@/lib/types";

// Which reactions this browser has given, so a second tap takes it back.
const KEY = "bw:reactions";
type Given = Record<string, ReactionKind[]>;
const load = (): Given => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const save = (g: Given) => { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* private mode */ } };

type Burst = { id: number; emoji: string; x: number };

/** ❤️ 👏 🎂 under a wish. Anyone can react; counts update live on every screen. */
export default function ReactionBar({ wish, onReact }: { wish: Wish; onReact?: () => void }) {
  const { reactToWish } = useBirthday();
  const [given, setGiven] = useState<ReactionKind[]>([]);
  const [busy, setBusy] = useState<ReactionKind | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(() => { setGiven(load()[wish.id] ?? []); }, [wish.id]);

  const toggle = async (kind: ReactionKind, emoji: string, el: HTMLElement) => {
    if (busy) return;
    const had = given.includes(kind);
    const nextGiven = had ? given.filter((k) => k !== kind) : [...given, kind];
    setGiven(nextGiven);
    if (!had) {
      const id = Date.now() + Math.random();
      const x = el.offsetLeft + el.offsetWidth / 2;
      setBursts((b) => [...b, { id, emoji, x }]);
      setTimeout(() => setBursts((b) => b.filter((p) => p.id !== id)), 1100);
    }
    onReact?.();
    setBusy(kind);
    const ok = await reactToWish(wish.id, kind, had ? -1 : 1);
    setBusy(null);
    if (ok) {
      const all = load();
      if (nextGiven.length) all[wish.id] = nextGiven; else delete all[wish.id];
      save(all);
    } else {
      setGiven(given); // roll back
    }
  };

  return (
    <div className="reactions" role="group" aria-label="React to this wish">
      {REACTIONS.map((r) => {
        const count = wish[r.field];
        const on = given.includes(r.kind);
        return (
          <button
            key={r.kind}
            type="button"
            className={`reaction ${on ? "on" : ""}`}
            aria-pressed={on}
            aria-label={`${r.label}: ${count}`}
            title={on ? `Remove your ${r.label.toLowerCase()}` : r.label}
            onClick={(e) => toggle(r.kind, r.emoji, e.currentTarget)}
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
