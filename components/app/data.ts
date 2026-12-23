"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { isConfigured, supabase } from "@/lib/supabase";
import { birthdayFromRow, type Birthday } from "@/lib/types";
import { CELEBRATION_HOURS, phaseAt, splitDuration, zonedMidnight, type Phase } from "@/lib/time";

export type PageRow = Birthday & { createdAt: string; wishCount: number; mediaCount: number };
export type Notice = { id: string; title: string; body: string; tone: string };

/** Status of a page right now: countdown → celebration (48 h) → memories, in its own time zone. */
export function pageStatus(b: Birthday, now = Date.now()) {
  const revealAt = zonedMidnight(b.celebrateOn, b.timezone);
  const closesAt = revealAt + CELEBRATION_HOURS * 3600_000;
  const phase: Phase = phaseAt(now, revealAt);
  return { phase, revealAt, closesAt };
}

export function span(ms: number) {
  const t = splitDuration(Math.max(0, ms));
  return t.days >= 1 ? `${t.days} day${t.days === 1 ? "" : "s"}` : t.hours >= 1 ? `${t.hours} h` : `${t.minutes} min`;
}

/** Your own pages (admins included: reported pages live on /admin), with wish and photo counts. */
export function useMyPages() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [pages, setPages] = useState<PageRow[] | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!uid || !isConfigured) return;
    const sb = supabase();
    const { data, error } = await sb.from("birthdays").select("*").eq("owner_id", uid).order("created_at", { ascending: false });
    if (error) { setError(error.message); return; }
    const rows = (data ?? []).map((r) => ({ ...birthdayFromRow(r), createdAt: r.created_at as string, wishCount: 0, mediaCount: 0 }));
    const ids = rows.map((r) => r.id);
    if (ids.length) {
      const [w, m] = await Promise.all([
        sb.from("wishes").select("birthday_id").in("birthday_id", ids).eq("hidden", false),
        sb.from("media").select("birthday_id").in("birthday_id", ids),
      ]);
      const count = (list: { birthday_id: string }[] | null, id: string) => (list ?? []).filter((x) => x.birthday_id === id).length;
      rows.forEach((r) => { r.wishCount = count(w.data, r.id); r.mediaCount = count(m.data, r.id); });
    }
    setPages(rows);
    const { data: n } = await sb.from("owner_notices").select("id,title,body,tone").order("created_at", { ascending: false });
    setNotices(n ?? []);
  }, [uid]);

  useEffect(() => { load(); }, [load]);
  return { pages, notices, setNotices, error, reload: load };
}

const SEEN_KEY = "ww:alerts-seen";
export const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"); } catch { return []; } };
export const writeSeen = (ids: string[]) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(-300))); window.dispatchEvent(new Event("ww:alerts")); } catch { /* private mode */ } };

/** Ids of what Alerts would show right now; the badge counts the ones you haven't opened. */
export async function alertIds(uid: string): Promise<string[]> {
  const sb = supabase();
  const ids: string[] = [];
  const { data: n } = await sb.from("owner_notices").select("id");
  (n ?? []).forEach((x) => ids.push(`notice:${x.id}`));
  const { data: hidden } = await sb.from("birthdays").select("id").eq("owner_id", uid).eq("moderation", "hidden");
  (hidden ?? []).forEach((x) => ids.push(`hidden:${x.id}`));
  return ids;
}

export function useAlertCount() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!uid || !isConfigured) return;
    let live = true;
    const run = async () => {
      const ids = await alertIds(uid).catch(() => []);
      const seen = new Set(readSeen());
      if (live) setN(ids.filter((i) => !seen.has(i)).length);
    };
    run();
    window.addEventListener("ww:alerts", run);
    return () => { live = false; window.removeEventListener("ww:alerts", run); };
  }, [uid]);
  return n;
}
