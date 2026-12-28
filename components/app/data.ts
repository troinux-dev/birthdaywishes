"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { isConfigured, supabase } from "@/lib/supabase";
import { birthdayFromRow, type Birthday } from "@/lib/types";
import { CELEBRATION_HOURS, phaseAt, splitDuration, zonedMidnight, type Phase } from "@/lib/time";
import { DEFAULT_PREFS, type Saved } from "@/lib/reminders";
import { loadPrefs, loadSaved } from "./saved";
import { savedAlertIds } from "./AlertsExtras";

/** Guest views of one page: devices that opened it (each counts once, private browsing included). */
export type Views = { guests: number; today: number; days: number[] };
/** A transfer you made: a pending link, or one accepted that you can still undo (board 29). */
export type Transfer = { id: string; birthday_id: string; first_name: string; last_name: string; to_email: string; keep_copy: boolean; status: "pending" | "accepted"; expires_at: string; undo_until: string | null };
export type PageRow = Birthday & { /** Set on pages you gave away and kept to watch: the new owner's first name. */ viewOnly?: string; createdAt: string; wishCount: number; mediaCount: number; views: Views | null; /** New wishes per day, last 7 days in the page's time zone, today last. */ wishDays: number[] };
export type Notice = { id: string; title: string; body: string; tone: string; /** Set on "…’s page was transferred": Alerts offers Undo while the 24 hours last. */ transfer_id?: string | null };

/** Status of a page right now: countdown → celebration (48 h) → memories, in its own time zone. */
export function pageStatus(b: Birthday, now = Date.now()) {
  const revealAt = zonedMidnight(b.celebrateOn, b.timezone);
  const closesAt = revealAt + CELEBRATION_HOURS * 3600_000;
  const phase: Phase = phaseAt(now, revealAt);
  return { phase, revealAt, closesAt };
}

/** Counts of timestamps per day for the last 7 days in a time zone, oldest first, today last. */
export function perDay(times: string[], tz: string, now = Date.now()): number[] {
  const key = (t: number) => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz || "Africa/Johannesburg" }).format(t); } catch { return new Date(t).toISOString().slice(0, 10); } };
  const days = [6, 5, 4, 3, 2, 1, 0].map((g) => key(now - g * 86400_000));
  const out = days.map(() => 0);
  for (const t of times) { const i = days.indexOf(key(Date.parse(t))); if (i >= 0) out[i]++; }
  return out;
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
  const [transfers, setTransfers] = useState<Transfer[]>([]);

  const load = useCallback(async () => {
    if (!uid || !isConfigured) return;
    const sb = supabase();
    const { data, error } = await sb.from("birthdays").select("*").eq("owner_id", uid).order("created_at", { ascending: false });
    if (error) { setError(error.message); return; }
    const rows = (data ?? []).map((r) => ({ ...birthdayFromRow(r), createdAt: r.created_at as string, wishCount: 0, mediaCount: 0, views: null as Views | null, wishDays: [0, 0, 0, 0, 0, 0, 0] }));
    const ids = rows.map((r) => r.id);
    if (ids.length) {
      const [w, m, v] = await Promise.all([
        sb.from("wishes").select("birthday_id,created_at").in("birthday_id", ids).eq("hidden", false),
        sb.from("media").select("birthday_id").in("birthday_id", ids),
        sb.rpc("my_page_views"),
      ]);
      const count = (list: { birthday_id: string }[] | null, id: string) => (list ?? []).filter((x) => x.birthday_id === id).length;
      const views = new Map<string, Views>(((v.data ?? []) as (Views & { birthday_id: string })[]).map((x) =>
        [x.birthday_id, { guests: Number(x.guests) || 0, today: Number(x.today) || 0, days: (x.days ?? []).map(Number) }]));
      rows.forEach((r) => { r.wishDays = perDay(((w.data ?? []) as { birthday_id: string; created_at: string }[]).filter((x) => x.birthday_id === r.id).map((x) => x.created_at), r.timezone); });
      rows.forEach((r) => { r.wishCount = count(w.data, r.id); r.mediaCount = count(m.data, r.id); r.views = v.error ? null : views.get(r.id) ?? { guests: 0, today: 0, days: [0, 0, 0, 0, 0, 0, 0] }; });
    }
    // Pages you gave away but kept, view only, and your transfers (pending links, undo windows).
    const [vp, tr] = await Promise.all([sb.rpc("my_view_pages"), sb.rpc("my_transfers")]);
    type ViewRow = { id: string; slug: string; first_name: string; last_name: string; birth_date: string; celebrate_on: string; timezone: string; theme: string; tagline: string; created_at: string; owner_name: string; wish_count: number; media_count: number };
    const viewRows: PageRow[] = ((vp.error ? [] : vp.data ?? []) as ViewRow[]).map((r) => ({
      ...birthdayFromRow({ ...r, theme_options: {}, moderation: "ok" }), viewOnly: r.owner_name || "Someone", createdAt: r.created_at,
      wishCount: Number(r.wish_count) || 0, mediaCount: Number(r.media_count) || 0, views: null, wishDays: [0, 0, 0, 0, 0, 0, 0] }));
    setPages([...rows, ...viewRows]);
    setTransfers((tr.error ? [] : tr.data ?? []) as Transfer[]);
    const { data: n } = await sb.from("owner_notices").select("id,title,body,tone,transfer_id").order("created_at", { ascending: false });
    setNotices(n ?? []);
  }, [uid]);

  useEffect(() => { load(); }, [load]);

  // Guest views change while Home is open: refresh just the counts every 30 s and on coming back to the tab.
  const refreshViews = useCallback(async () => {
    if (!uid || !isConfigured || document.visibilityState !== "visible") return;
    const { data, error } = await supabase().rpc("my_page_views");
    if (error || !data) return;
    const views = new Map<string, Views>(((data ?? []) as (Views & { birthday_id: string })[]).map((x) =>
      [x.birthday_id, { guests: Number(x.guests) || 0, today: Number(x.today) || 0, days: (x.days ?? []).map(Number) }]));
    setPages((rows) => rows?.map((r) => {
      const v = views.get(r.id);
      return v && (v.guests !== r.views?.guests || v.today !== r.views?.today || v.days.join() !== r.views?.days.join()) ? { ...r, views: v } : r;
    }) ?? rows);
  }, [uid]);
  useEffect(() => {
    const t = setInterval(refreshViews, 30_000);
    document.addEventListener("visibilitychange", refreshViews);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", refreshViews); };
  }, [refreshViews]);
  return { pages, notices, setNotices, error, reload: load, transfers };
}

const SEEN_KEY = "ww:alerts-seen";
export const readSeen = (): string[] => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"); } catch { return []; } };
export const writeSeen = (ids: string[]) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(ids.slice(-300))); window.dispatchEvent(new Event("ww:alerts")); } catch { /* private mode */ } };

const DONE_KEY = "ww:alerts-done";
/** Alerts marked as viewed (removed from the list). Each reminder step has its own id, so the next one still shows. */
export const readDone = (): string[] => { try { return JSON.parse(localStorage.getItem(DONE_KEY) ?? "[]"); } catch { return []; } };
export const writeDone = (ids: string[]) => { try { localStorage.setItem(DONE_KEY, JSON.stringify([...new Set(ids)].slice(-500))); window.dispatchEvent(new Event("ww:alerts")); } catch { /* private mode */ } };

/** Ids of what Alerts would show right now (same rules as the Alerts screen); the badge counts the unseen ones. */
export async function alertIds(uid: string): Promise<string[]> {
  const sb = supabase();
  const ids: string[] = [];
  const now = Date.now();
  const [{ data: n }, { data: own }, saved, prefs] = await Promise.all([
    sb.from("owner_notices").select("id"),
    sb.from("birthdays").select("id,first_name,celebrate_on,timezone,moderation").eq("owner_id", uid),
    loadSaved().catch(() => [] as Saved[]),
    loadPrefs(uid).catch(() => DEFAULT_PREFS),
  ]);
  (n ?? []).forEach((x) => ids.push(`notice:${x.id}`));
  for (const r of own ?? []) {
    if (r.moderation === "hidden") ids.push(`hidden:${r.id}`);
    const revealAt = zonedMidnight(r.celebrate_on, r.timezone);
    const ph = phaseAt(now, revealAt);
    if (ph === "celebration") ids.push(`today:${r.id}:${r.celebrate_on}`);
    else if (ph === "countdown" && revealAt - now < 10 * 86400_000) ids.push(`soon:${r.id}:${r.celebrate_on}`);
  }
  // Same rule as the Alerts list: a saved birthday with a live page has no separate reminder.
  const live = (own ?? []).filter((r) => phaseAt(now, zonedMidnight(r.celebrate_on, r.timezone)) !== "memories")
    .map((r) => `${String(r.first_name).trim().toLowerCase()}|${String(r.celebrate_on).slice(5)}`);
  const pad = (n: number) => String(n).padStart(2, "0");
  ids.push(...savedAlertIds(saved.filter((s) => !live.includes(`${s.first_name.trim().toLowerCase()}|${pad(s.birth_month)}-${pad(s.birth_day)}`)), prefs.remind_days));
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
      const seen = new Set([...readSeen(), ...readDone()]);
      if (live) setN(ids.filter((i) => !seen.has(i)).length);
    };
    run();
    window.addEventListener("ww:alerts", run);
    window.addEventListener("ww:saved", run);
    return () => { live = false; window.removeEventListener("ww:alerts", run); window.removeEventListener("ww:saved", run); };
  }, [uid]);
  return n;
}
