"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { PageRow } from "./data";
import { Icon } from "./icons";
import { useSaved } from "./saved";
import { mmdd } from "@/lib/reminders";

/** Dots on the week strip: purple for your pages, gold for saved birthdays (keyed MM-DD). */
export function useWeekDots(pages: PageRow[]) {
  const saved = useSaved();
  return useMemo(() => {
    const out: Record<string, ("page" | "saved")[]> = {};
    for (const p of pages) (out[p.celebrateOn.slice(5)] ??= []).push("page");
    for (const s of saved ?? []) (out[mmdd(s)] ??= []).push("saved");
    return out;
  }, [pages, saved]);
}

const SKIP = "ww:skip-add3";

/** After the first page: ask for 3 friends' birthdays (can be skipped). Fills the Calendar, brings people back. */
export function HomeExtras({ pages }: { pages: PageRow[] }) {
  const saved = useSaved();
  const [skipped, setSkipped] = useState(true);
  useEffect(() => { try { setSkipped(!!localStorage.getItem(SKIP)); } catch { setSkipped(false); } }, []);
  if (skipped || !pages.length || !saved || saved.length >= 3) return null;
  return (
    <div className="add3" role="region" aria-label="Add birthdays">
      <span className="add3-ico"><Icon name="calendar" size={20} /></span>
      <span className="add3-txt"><b>Add 3 birthdays you don’t want to forget</b><small>{saved.length ? `${saved.length} of 3 added. ` : ""}Wish Well reminds you before each one.</small></span>
      <Link className="cal-btn" href="/calendar?add=1">Add</Link>
      <button type="button" className="add3-x" aria-label="Not now" onClick={() => { try { localStorage.setItem(SKIP, "1"); } catch { /* private mode */ } setSkipped(true); }}><Icon name="x" size={16} /></button>
    </div>
  );
}
