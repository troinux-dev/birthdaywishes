"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { MEDIA_BUCKET, isConfigured, supabase } from "@/lib/supabase";
import { prepareImage } from "@/lib/image";
import { ageFor, birthdayFromRow, type Birthday, type MediaView, type ReactionKind, type Wish, type WishColor } from "@/lib/types";

export type { MediaView } from "@/lib/types";

export type ReactTarget = "wish" | "media";

export const MAX_VIDEO_SECONDS = 60;
export const MAX_FILE_MB = 50; // Supabase Free plan per-file limit

type Status = "loading" | "ready" | "not-found" | "error";
type Editable = Pick<Birthday, "firstName" | "lastName" | "birthDate" | "tagline" | "theme">;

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
  addMedia: (files: File[]) => Promise<string[]>;
  updateMedia: (id: string, patch: { caption?: string; inBalloons?: boolean }) => Promise<void>;
  removeMedia: (m: MediaView) => Promise<void>;
  addWish: (w: { from: string; text: string; color: WishColor }) => Promise<string | null>;
  removeWish: (id: string) => Promise<void>;
  setWishHidden: (id: string, hidden: boolean) => Promise<void>;
  react: (target: ReactTarget, id: string, kind: ReactionKind | null, previous: ReactionKind | null) => Promise<boolean>;
  editorOpen: boolean;
  setEditorOpen: (open: boolean) => void;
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
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadBirthday = useCallback(async () => {
    const { data, error } = await supabase().rpc("get_birthday", { p_slug: slug });
    if (error) { setError(error.message); setStatus("error"); return null; }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) { setStatus("not-found"); return null; }
    const b = birthdayFromRow(row);
    if (!saveTimer.current) { bdayRef.current = b; setBirthday(b); }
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
      id: r.id, kind: r.kind, path: r.path, caption: r.caption, inBalloons: r.in_balloons, createdAt: r.created_at,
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
      await loadContent(b.id);

      // Live updates for messages/photos; name/date changes are picked up every 30s.
      const sb = supabase();
      let t: ReturnType<typeof setTimeout>;
      const bump = () => { clearTimeout(t); t = setTimeout(() => loadContent(b.id), 300); };
      const channel = sb
        .channel(`birthday-${b.id}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "wishes", filter: `birthday_id=eq.${b.id}` }, bump)
        .on("postgres_changes", { event: "*", schema: "public", table: "media", filter: `birthday_id=eq.${b.id}` }, bump)
        .subscribe();
      // Fallback refresh: picks up name/theme changes and wishes an admin hid
      // (hidden rows stop being sent to visitors, so no realtime event reaches them).
      const poll = setInterval(() => { loadBirthday(); loadContent(b.id); }, 30000);
      cleanup = () => { sb.removeChannel(channel); clearInterval(poll); clearTimeout(t); };
    })();
    return () => { cancelled = true; cleanup(); };
  }, [loadBirthday, loadContent]);

  const updateBirthday = useCallback((patch: Partial<Editable>) => {
    if (!bdayRef.current) return;
    const next = { ...bdayRef.current, ...patch };
    bdayRef.current = next;
    setBirthday(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const b = bdayRef.current!;
      const { error } = await supabase().from("birthdays").update({
        first_name: b.firstName, last_name: b.lastName, birth_date: b.birthDate, tagline: b.tagline, theme: b.theme,
      }).eq("id", b.id);
      saveTimer.current = null;
      if (error) alert(`Couldn't save: ${error.message}`);
    }, 700);
  }, []);

  const addMedia = useCallback(async (files: File[]) => {
    const b = bdayRef.current;
    if (!b) return ["Birthday not loaded"];
    const sb = supabase();
    const errors: string[] = [];
    for (const original of files) {
      let f = original;
      const kind = f.type.startsWith("video/") ? "video"
        : f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name) ? "image" : null;
      if (!kind) { errors.push(`${f.name}: not an image or video`); continue; }
      if (kind === "image") {
        try { f = await prepareImage(f); }
        catch (e) { errors.push(`${f.name}: ${(e as Error).message}`); continue; }
      }
      if (f.size > MAX_FILE_MB * 1024 * 1024) { errors.push(`${f.name}: files must be under ${MAX_FILE_MB} MB`); continue; }
      if (kind === "video") {
        const d = await videoDuration(f);
        if (d > MAX_VIDEO_SECONDS) { errors.push(`${f.name}: keep videos under ${MAX_VIDEO_SECONDS}s (this one is ${Math.round(d)}s)`); continue; }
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

  const updateMedia = useCallback(async (id: string, patch: { caption?: string; inBalloons?: boolean }) => {
    const row: Record<string, unknown> = {};
    if (patch.caption !== undefined) row.caption = patch.caption;
    if (patch.inBalloons !== undefined) row.in_balloons = patch.inBalloons;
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
    await refresh();
    return error ? error.message : null;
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
    age: birthday ? ageFor(birthday.birthDate) : 0,
    tagline: birthday?.tagline ?? "",
  };

  return (
    <BirthdayCtx.Provider
      value={{
        status, ready: status === "ready", error, slug, birthday, settings, media, wishes,
        updateBirthday, addMedia, updateMedia, removeMedia, addWish, removeWish, setWishHidden, react, editorOpen, setEditorOpen,
      }}
    >
      {children}
    </BirthdayCtx.Provider>
  );
}
