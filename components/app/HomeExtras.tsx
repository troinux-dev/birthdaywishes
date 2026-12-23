"use client";

import { useMemo } from "react";
import type { PageRow } from "./data";

/** Dots on the week strip: purple for your pages (keyed MM-DD). Saved birthdays join in the Calendar update. */
export function useWeekDots(pages: PageRow[]) {
  return useMemo(() => {
    const out: Record<string, ("page" | "saved")[]> = {};
    for (const p of pages) (out[p.celebrateOn.slice(5)] ??= []).push("page");
    return out;
  }, [pages]);
}

/** Space on Home for prompts (e.g. "add 3 birthdays") added by later updates. */
export function HomeExtras(_: { pages: PageRow[] }) {
  return null;
}
