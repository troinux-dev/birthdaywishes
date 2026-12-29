"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_FILE_MB, MAX_VIDEO_SECONDS, useBirthday, videoLimit } from "../BirthdayProvider";
import { REACTIONS } from "@/lib/types";
import { ItemMenu, ShowFilter, useUndo } from "./useUndo";

/**
 * Upload photos and short videos, then caption, float, hide or delete them (board 27).
 * Hidden items stay here for the owner and never reach the public page. Delete waits 6 s for Undo.
 */
export default function MediaManager() {
  const { allMedia, addMedia, updateMedia, removeMedia } = useBirthday();
  const [filter, setFilter] = useState<"all" | "shown" | "hidden">("all");
  const { later, done, pending, toast } = useUndo();
  const live = allMedia.filter((m) => !pending.has(m.id));
  const hiddenCount = live.filter((m) => m.hidden).length;
  const media = live.filter((m) => filter === "all" || (filter === "hidden" ? m.hidden : !m.hidden));
  const what = (m: { kind: string }) => (m.kind === "video" ? "Video" : "Photo");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  const [maxVideo, setMaxVideo] = useState(MAX_VIDEO_SECONDS);
  useEffect(() => { videoLimit().then(setMaxVideo); }, []);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    setBusy(true);
    setErrors(await addMedia(Array.from(files)));
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <>
        <div
          className={`drop ${drag ? "drag" : ""}`}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
        >
          <svg viewBox="0 0 24 24"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>
          <strong>{busy ? "Uploading…" : "Drop photos & short videos"}</strong>
          <small>or click to browse · up to {MAX_FILE_MB} MB · videos up to {maxVideo}s</small>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,image/avif,.heic,.heif,video/mp4,video/quicktime,video/webm" multiple hidden onChange={(e) => upload(e.target.files)} />
        </div>
        {errors.length > 0 && <ul className="errors">{errors.map((er) => <li key={er}>{er}</li>)}</ul>}

        {live.length > 0 && <ShowFilter value={filter} onChange={setFilter} total={live.length} hidden={hiddenCount} />}
        {filter === "hidden" && media.length === 0 && <p className="sf-empty">Nothing hidden. Hidden photos and videos stay here for you; guests never see them.</p>}
        {media.length > 0 && (
          <ul className="media-list">
            {media.map((m) => (
              <li key={m.id} className={m.hidden ? "is-hidden" : ""}>
                <div className="thumb">
                  {m.hidden && <span className="hid-tag">Hidden</span>}
                  {m.kind === "image"
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={m.url} alt="" />
                    : <video src={m.url} muted playsInline preload="metadata" />}
                  {m.kind === "video" && <span className="badge">▶</span>}
                </div>
                <div className="media-meta">
                  <input
                    key={m.id + m.caption}
                    defaultValue={m.caption}
                    maxLength={120}
                    placeholder="Add a caption…"
                    onBlur={(e) => e.target.value !== m.caption && updateMedia(m.id, { caption: e.target.value })}
                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                  />
                  {REACTIONS.some((r) => (m.reactions[r.kind] ?? 0) > 0) && (
                    <small className="media-counts">
                      {REACTIONS.filter((r) => (m.reactions[r.kind] ?? 0) > 0).map((r) => `${r.emoji} ${m.reactions[r.kind]}`).join("  ")}
                    </small>
                  )}
                  {m.kind === "image" && (
                    <label className="check">
                      <input type="checkbox" checked={m.inBalloons} onChange={(e) => updateMedia(m.id, { inBalloons: e.target.checked })} />
                      Float in a balloon
                    </label>
                  )}
                </div>
                <ItemMenu label={m.caption || what(m)} hidden={m.hidden}
                  onHide={() => {
                    const to = !m.hidden;
                    void updateMedia(m.id, { hidden: to });
                    done(to ? `${what(m)} hidden from the page` : `${what(m)} back on the page`, () => void updateMedia(m.id, { hidden: !to }), to ? "eyeOff" : "eye");
                  }}
                  onDelete={() => later(m.id, `${what(m)} deleted`, () => removeMedia(m))} />
              </li>
            ))}
          </ul>
        )}
        {toast}
    </>
  );
}
