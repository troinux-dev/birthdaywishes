"use client";

import { useRef, useState } from "react";
import { MAX_FILE_MB, MAX_VIDEO_SECONDS, useBirthday } from "../BirthdayProvider";
import { REACTIONS } from "@/lib/types";

/** Upload photos and short videos, then caption, float or delete them. Used in Customize and its Photos & videos pop-up. */
export default function MediaManager() {
  const { media, addMedia, updateMedia, removeMedia } = useBirthday();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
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
          <small>or click to browse · up to {MAX_FILE_MB} MB · videos up to {MAX_VIDEO_SECONDS}s</small>
          <input ref={fileRef} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        </div>
        {errors.length > 0 && <ul className="errors">{errors.map((er) => <li key={er}>{er}</li>)}</ul>}

        {media.length > 0 && (
          <ul className="media-list">
            {media.map((m) => (
              <li key={m.id}>
                <div className="thumb">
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
                <button className="del" onClick={() => confirm("Delete this file?") && removeMedia(m)} aria-label="Remove">×</button>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
