"use client";

import { createContext, useMemo, useCallback, useContext, useEffect, useRef, useState } from "react";
import { MEDIA_BUCKET, isConfigured, supabase } from "@/lib/supabase";
import { prepareImage } from "@/lib/image";
import { recordView } from "@/lib/device";
import { ageOn, birthdayFromRow, type Birthday, type MediaView, type ReactionKind, type Wish, type WishColor } from "@/lib/types";
import { CELEBRATION_HOURS, phaseAt, zonedMidnight, type Phase } from "@/lib/time";
import { fireCannons } from "./Confetti";

export type { MediaView } from "@/lib/types";

export type ReactTarget = "wish" | "media";

export const MAX_VIDEO_SECONDS = 60; // Free and Pro; Pro Plus: 120 (v0.20.5)
/** The signed-in owner's video length limit from their plan (60 s, or 2 minutes on Pro Plus). */
export async function videoLimit(): Promise<number> {
  try { const { data } = await supabase().rpc("my_plan"); const n = Number(data?.video_seconds); return n >= MAX_VIDEO_SECONDS && n <= 600 ? n : MAX_VIDEO_SECONDS; }
  catch { return MAX_VIDEO_SECONDS; }
}
export const MAX_FILE_MB = 50; // Supabase Free plan per-file limit

type Status = "loading" | "ready" | "not-found" | "hidden" | "error";
type Editable = Pick<Birthday, "firstName" | "lastName" | "birthDate" | "tagline" | "celebrateOn" | "timezone">;

type Ctx = {
  status: Status;
  ready: boolean;
  error: string | null;
  slug: string;
  birthday: Birthday | null;
  /** Shortcut for pages: name, age and tagline of the birthday person. */
  settings: { firstName: string; lastName: string; age: number; tagline: string };
  media: MediaView[];
  wishes: Wish[];
  updateBirthday: (patch: Partial<Editable>) => void;
  /** Switches theme only; resolves to an error message, or null when saved. */
  updateTheme: (theme: string, options?: Birthday["themeOptions"]) => Promise<string | null>;
  addMedia: (files: File[]) => Promise<string[]>;
  updateMedia: (id: string, patch: { caption?: string; inBalloons?: boolean; hidden?: boolean }) => Promise<void>;
  /** Every photo and video, hidden ones included (for the owner's manager). `media` holds only what guests see. */
  allMedia: MediaView[];
  removeMedia: (m: MediaView) => Promise<void>;
  addWish: (w: { from: string; text: string; color: WishColor }) => Promise<string | null>;
  removeWish: (id: string) => Promise<void>;
  setWishHidden: (id: string, hidden: boolean) => Promise<void>;
  react: (target: ReactTarget, id: string, kind: ReactionKind | null, previous: ReactionKind | null) => Promise<boolean>;
  editorOpen: boolean;
  setEditorOpen: (open: boolean) => void;
  /** countdown → celebration (48 h) → memories, at midnight in the page's time zone (server clock). */
  phase: Phase;
  /** The real phase, ignoring an admin's reveal preview. */
  truePhase: Phase;
  revealAt: number; // ms since epoch
  closesAt: number;
  /** Current time on the server's clock (ms), for countdowns. */
  serverNow: () => number;
  /** Wishes collected so far (including sealed ones). */
  wishCount: number;
  previewReveal: boolean;
  setPreviewReveal: (on: boolean) => void;
};

const BirthdayCtx = createContext<Ctx | null>(null);

export function useBirthday() {
  const c = useContext(BirthdayCtx);
  if (!c) throw new Error("useBirthday must be used inside <BirthdayProvider>");
  return c;
}

function videoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    v.preload = "metadata";
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(v.duration); };
    v.onerror = () => { URL.revokeObjectURL(url); resolve(NaN); };
    v.src = url;
  });
}

export function BirthdayProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [birthday, setBirthday] = useState<Birthday | null>(null);
  const [media, setMedia] = useState<MediaView[]>([]);
  const mediaRef = useRef<MediaView[]>([]);
  mediaRef.current = media;
  const [wishes, setWishes] = useState<Wish[]>([]);
  const wishesRef = useRef<Wish[]>([]);
  wishesRef.current = wishes;
  const [editorOpen, setEditorOpen] = useState(false);
  const bdayRef = useRef<Birthday | null>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof supabase>["channel"]> | null>(null);
  const [revealAt, setRevealAt] = useState(0);
  const [wishCount, setWishCount] = useState(0);
  const [previewReveal, setPreviewReveal] = useState(false);
  const offsetRef = useRef(0); // server clock − device clock
  const serverNow = useCallback(() => Date.now() + offsetRef.current, []);
  const [truePhase, setTruePhase] = useState<Phase>("celebration");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadBirthday = useCallback(async () => {
    const t0 = Date.now();
    const { data, error } = await supabase().rpc("get_birthday_page", { p_slug: slug });
    if (error) { setError(error.message); setStatus("error"); return null; }
    if (data?.hidden) { setStatus("hidden"); return null; }
    if (!data?.birthday) { setStatus("not-found"); return null; }
    const b = birthdayFromRow(data.birthday);
    offsetRef.current = Date.parse(data.server_now) - (t0 + Date.now()) / 2;
    setWishCount(Number(data.wish_count) || 0);
    if (!saveTimer.current) {
      bdayRef.current = b;
      setBirthday(b);
      setRevealAt(Date.parse(data.reveal_at));
    }
    return b;
  }, [slug]);

  const loadContent = useCallback(async (id: string) => {
    const sb = supabase();
    const [w, m] = await Promise.all([
      sb.from("wishes").select("*").eq("birthday_id", id).order("created_at"),
      sb.from("media").select("*").eq("birthday_id", id).order("created_at"),
    ]);
    if (w.error || m.error) { setError((w.error || m.error)!.message); setStatus("error"); return; }
    setWishes((w.data ?? []).map((r) => ({ id: r.id, from: r.from_name, text: r.body, color: r.color, createdAt: r.created_at, hidden: !!r.hidden,
      reactions: r.reactions ?? {},
    })));
    setMedia((m.data ?? []).map((r) => ({
      id: r.id, kind: r.kind, path: r.path, caption: r.caption, inBalloons: r.in_balloons, hidden: !!r.hidden, createdAt: r.created_at,
      reactions: r.reactions ?? {},
      url: sb.storage.from(MEDIA_BUCKET).getPublicUrl(r.path).data.publicUrl,
    })));
    setStatus("ready");
  }, []);

  const refresh = useCallback(async () => {
    const id = bdayRef.current?.id;
    if (id) await loadContent(id);
  }, [loadContent]);

  useEffect(() => {
    if (!isConfigured) { setError("Supabase isn’t configured"); setStatus("error"); return; }
    let cancelled = false;
    let cleanup = () => {};
    (async () => {
      const b = await loadBirthday();
      if (!b || cancelled) return;
      recordView(slug); // guest views: once per device (the owner isn't counted)
      await loadContent(b.id);

      // Live updates for messages/photos; name/date changes are picked up every 30s.
      const sb = supabase();
      let t: ReturnType<typeof setTimeout>;
      const bump = () => { clearTimeout(t); t = setTimeout(() => loadContent(b.id), 300); };
      const channel = sb
        .channel(`birthday-${b.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "wishes", filter: `birthday_id=eq.${b.id}` }, bump)
        .on("postgres_changes", { event: "*", schema: "public", table: "media", filter: `birthday_id=eq.${b.id}` }, bump)
        // An admin switched the theme: re-read the page so open screens change straight away.
        .on("broadcast", { event: "theme" }, () => { loadBirthday(); })
        .subscribe();
      channelRef.current = channel;
      const onVisible = () => { if (document.visibilityState === "visible") loadBirthday(); };
      document.addEventListener("visibilitychange", onVisible);
      // Fallback refresh: picks up name/theme changes and wishes an admin hid
      // (hidden rows stop being sent to visitors, so no realtime event reaches them).
      const poll = setInterval(() => { loadBirthday(); loadContent(b.id); }, 30000);
      cleanup = () => { sb.removeChannel(channel); channelRef.current = null; clearInterval(poll); clearTimeout(t); document.removeEventListener("visibilitychange", onVisible); };
    })();
    return () => { cancelled = true; cleanup(); };
  }, [loadBirthday, loadContent]);

  // Phase follows the server clock; switch exactly at the reveal and at the close.
  const prevPhase = useRef<Phase | null>(null);
  useEffect(() => {
    if (!revealAt) return;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = serverNow();
      const p = phaseAt(now, revealAt);
      setTruePhase(p);
      if (prevPhase.current === "countdown" && p === "celebration") {
        // The big moment: open the sealed wishes and celebrate.
        refresh();
        setTimeout(fireCannons, 400);
      }
      prevPhase.current = p;
      const next = p === "countdown" ? revealAt : p === "celebration" ? revealAt + CELEBRATION_HOURS * 3600_000 : 0;
      if (next) t = setTimeout(tick, Math.min(Math.max(next - now + 50, 50), 60_000));
    };
    tick();
    return () => clearTimeout(t);
  }, [revealAt, serverNow, refresh]);

  const phase: Phase = previewReveal && truePhase === "countdown" ? "celebration" : truePhase;

  const updateBirthday = useCallback((patch: Partial<Editable>) => {
    if (!bdayRef.current) return;
    const next = { ...bdayRef.current, ...patch };
    bdayRef.current = next;
    setBirthday(next);
    if (patch.celebrateOn || patch.timezone) setRevealAt(zonedMidnight(next.celebrateOn, next.timezone));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const b = bdayRef.current!;
      const { error } = await supabase().from("birthdays").update({
        first_name: b.firstName, last_name: b.lastName, birth_date: b.birthDate, tagline: b.tagline,
        celebrate_on: b.celebrateOn, timezone: b.timezone,
      }).eq("id", b.id);
      saveTimer.current = null;
      if (error) alert(`Couldn't save: ${error.message}`);
    }, 700);
  }, []);

  /** Switches the theme. Writes only theme + theme_options: none of the page's details can change. */
  const updateTheme = useCallback(async (theme: string, themeOptions: Birthday["themeOptions"] = {}) => {
    const b = bdayRef.current;
    if (!b) return "Not loaded";
    const prev = { theme: b.theme, themeOptions: b.themeOptions };
    const next = { ...b, theme, themeOptions };
    bdayRef.current = next;
    setBirthday(next);
    const { error } = await supabase().from("birthdays").update({ theme, theme_options: themeOptions }).eq("id", b.id);
    if (error) {
      const back = { ...bdayRef.current!, ...prev };
      bdayRef.current = back;
      setBirthday(back);
      return /memories/i.test(error.message) ? "Themes are locked in Memories." : `Couldn't change the theme: ${error.message}`;
    }
    channelRef.current?.send({ type: "broadcast", event: "theme", payload: { theme } });
    return null;
  }, []);

  const addMedia = useCallback(async (files: File[]) => {
    const b = bdayRef.current;
    if (!b) return ["Birthday not loaded"];
    const sb = supabase();
    const errors: string[] = [];
    const maxVideo = files.some((x) => x.type.startsWith("video/")) ? await videoLimit() : MAX_VIDEO_SECONDS;
    for (const original of files) {
      let f = original;
      // Only real photo and video formats (#122): SVG and other types can carry script.
      const kind = /^video\/(mp4|quicktime|webm)$/.test(f.type) ? "video"
        : /^image\/(jpeg|png|webp|gif|heic|heif|avif)$/.test(f.type) || (!f.type && /\.hei[cf]$/i.test(f.name)) ? "image" : null;
      if (!kind) { errors.push(`${f.name}: use a photo (JPEG, PNG, WebP, GIF, HEIC) or a video (MP4, MOV, WebM)`); continue; }
      if (kind === "image") {
        try { f = await prepareImage(f); }
        catch (e) { errors.push(`${f.name}: ${(e as Error).message}`); continue; }
      }
      if (f.size > MAX_FILE_MB * 1024 * 1024) { errors.push(`${f.name}: files must be under ${MAX_FILE_MB} MB`); continue; }
      if (kind === "video") {
        const d = await videoDuration(f);
        if (d > maxVideo) { errors.push(`${f.name}: keep videos under ${maxVideo}s${maxVideo === MAX_VIDEO_SECONDS ? " (Pro Plus: 2 minutes)" : ""} (this one is ${Math.round(d)}s)`); continue; }
      }
      const ext = (f.name.split(".").pop() || (kind === "image" ? "jpg" : "mp4")).toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${b.id}/${kind}s/${crypto.randomUUID()}.${ext}`;
      const up = await sb.storage.from(MEDIA_BUCKET).upload(path, f, { contentType: f.type, cacheControl: "31536000" });
      if (up.error) { errors.push(`${f.name}: ${up.error.message}`); continue; }
      const ins = await sb.from("media").insert({ birthday_id: b.id, kind, path, in_balloons: kind === "image" });
      if (ins.error) {
        await sb.storage.from(MEDIA_BUCKET).remove([path]);
        errors.push(`${f.name}: ${ins.error.message}`);
      }
    }
    await refresh();
    return errors;
  }, [refresh]);

  const updateMedia = useCallback(async (id: string, patch: { caption?: string; inBalloons?: boolean; hidden?: boolean }) => {
    const row: Record<string, unknown> = {};
    if (patch.caption !== undefined) row.caption = patch.caption;
    if (patch.inBalloons !== undefined) row.in_balloons = patch.inBalloons;
    if (patch.hidden !== undefined) {
      row.hidden = patch.hidden;
      setMedia((ms) => ms.map((m) => (m.id === id ? { ...m, hidden: !!patch.hidden } : m))); // instant on screen
    }
    const { error } = await supabase().from("media").update(row).eq("id", id);
    if (error) alert(error.message);
    await refresh();
  }, [refresh]);

  const removeMedia = useCallback(async (m: MediaView) => {
    const sb = supabase();
    const { error } = await sb.from("media").delete().eq("id", m.id);
    if (error) { alert(error.message); return; }
    await sb.storage.from(MEDIA_BUCKET).remove([m.path]);
    await refresh();
  }, [refresh]);

  const addWish = useCallback(async (w: { from: string; text: string; color: WishColor }) => {
    const b = bdayRef.current;
    if (!b) return "Birthday not loaded";
    const { error } = await supabase().from("wishes").insert({ birthday_id: b.id, from_name: w.from, body: w.text, color: w.color });
    if (error) {
      // The database is the judge: wishes close 48 hours after the celebration day starts.
      return /row-level security/i.test(error.message)
        ? "Wishes for this birthday are closed. You can still react to the memories."
        : error.message;
    }
    setWishCount((c) => c + 1);
    await refresh();
    return null;
  }, [refresh]);

  /**
   * One reaction per visitor per wish/photo/video. `previous` is the visitor's current reaction
   * (if any): tapping the same emoji removes it, tapping another moves it there.
   * Optimistic: counts change on screen immediately, then take the server's numbers.
   */
  const react = useCallback(async (target: ReactTarget, id: string, kind: ReactionKind | null, previous: ReactionKind | null) => {
    type R = { id: string; reactions: Partial<Record<ReactionKind, number>> };
    const setList = (fn: (x: R) => R) => {
      if (target === "wish") setWishes((ws) => ws.map((w) => (w.id === id ? (fn(w) as Wish) : w)));
      else setMedia((ms) => ms.map((m) => (m.id === id ? (fn(m) as MediaView) : m)));
    };
    const bump = (x: R, k: ReactionKind, d: number): R =>
      ({ ...x, reactions: { ...x.reactions, [k]: Math.max(0, (x.reactions[k] ?? 0) + d) } });
    const list: R[] = target === "wish" ? wishesRef.current : mediaRef.current;
    const before = list.find((x) => x.id === id);
    setList((x) => { let y = x; if (previous) y = bump(y, previous, -1); if (kind) y = bump(y, kind, 1); return y; });

    const call = (k: ReactionKind, d: 1 | -1) =>
      target === "wish"
        ? supabase().rpc("react_to_wish", { p_wish_id: id, p_reaction: k, p_delta: d })
        : supabase().rpc("react_to_media", { p_media_id: id, p_reaction: k, p_delta: d });
    let latest: R["reactions"] | null = null;
    if (previous) {
      const { data, error } = await call(previous, -1);
      if (error || !data) { if (before) setList(() => before); return false; }
      latest = data;
    }
    if (kind) {
      const { data, error } = await call(kind, 1);
      if (error || !data) { await refresh(); return false; }
      latest = data;
    }
    if (latest) setList((x) => ({ ...x, reactions: latest! }));
    return true;
  }, [refresh]);

  const setWishHidden = useCallback(async (id: string, hidden: boolean) => {
    setWishes((ws) => ws.map((w) => (w.id === id ? { ...w, hidden } : w))); // instant on screen
    const { error } = await supabase().from("wishes").update({ hidden }).eq("id", id);
    if (error) alert(error.message);
    await refresh();
  }, [refresh]);

  const removeWish = useCallback(async (id: string) => {
    const { error } = await supabase().from("wishes").delete().eq("id", id);
    if (error) alert(error.message);
    await refresh();
  }, [refresh]);

  const settings = {
    firstName: birthday?.firstName ?? "",
    lastName: birthday?.lastName ?? "",
    age: birthday ? ageOn(birthday.birthDate, birthday.celebrateOn) : 0,
    tagline: birthday?.tagline ?? "",
  };

  const visibleMedia = useMemo(() => media.filter((m) => !m.hidden), [media]);

  return (
    <BirthdayCtx.Provider
      value={{
        status, ready: status === "ready", error, slug, birthday, settings, media: visibleMedia, allMedia: media, wishes,
        updateBirthday, updateTheme, addMedia, updateMedia, removeMedia, addWish, removeWish, setWishHidden, react, editorOpen, setEditorOpen,
        phase, truePhase, revealAt, closesAt: revealAt + CELEBRATION_HOURS * 3600_000, serverNow, wishCount,
        previewReveal, setPreviewReveal,
      }}
    >
      {children}
    </BirthdayCtx.Provider>
  );
}
