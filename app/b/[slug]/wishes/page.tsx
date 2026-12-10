"use client";

import { useEffect, useMemo, useState } from "react";
import { useBirthday, type MediaView } from "@/components/BirthdayProvider";
import { Backdrop } from "@/components/Decor";
import type { Wish } from "@/lib/types";

const SLIDE_MS = 7000; // how long a photo or message stays up

type Slide = { type: "media"; m: MediaView } | { type: "wish"; w: Wish };

export default function SlideshowPage() {
  const { ready, settings, media, wishes, setEditorOpen } = useBirthday();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  // Alternate photos/videos and messages.
  const slides = useMemo<Slide[]>(() => {
    const out: Slide[] = [];
    const n = Math.max(media.length, wishes.length);
    for (let k = 0; k < n; k++) {
      if (k < media.length) out.push({ type: "media", m: media[k] });
      if (k < wishes.length) out.push({ type: "wish", w: wishes[k] });
    }
    return out;
  }, [media, wishes]);

  const count = slides.length;
  const idx = count ? i % count : 0;
  const slide = slides[idx];
  const next = () => setI((v) => (v + 1) % Math.max(count, 1));
  const prev = () => setI((v) => (v - 1 + count) % Math.max(count, 1));

  // Load the next photo/video ahead of time so slides don't pop in on a slow connection.
  const upcoming = count > 1 ? slides[(idx + 1) % count] : undefined;
  useEffect(() => {
    if (upcoming?.type === "media" && upcoming.m.kind === "image") {
      const img = new Image();
      img.src = upcoming.m.url;
    }
  }, [upcoming]);

  // Auto-advance. Videos advance when they finish (see onEnded below).
  useEffect(() => {
    if (paused || count < 2 || slide?.type === "media" && slide.m.kind === "video") return;
    const t = setTimeout(next, SLIDE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, paused, count, slide]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  return (
    <main className={`stage show ${ready ? "is-ready" : ""}`}>
      <Backdrop />

      {ready && count === 0 && (
        <button className="show-empty" onClick={() => setEditorOpen(true)}>
          <strong>Nothing here yet</strong>
          <span>Open Customize to add messages, photos and videos for {settings.firstName || "the birthday star"}.</span>
        </button>
      )}

      {slide && (
        <div key={`${idx}-${slide.type === "media" ? slide.m.id : slide.w.id}`} className="slide">
          {slide.type === "media" ? (
            <>
              {/* Blurred copy fills the screen behind portrait or odd-sized media */}
              {slide.m.kind === "image"
                // eslint-disable-next-line @next/next/no-img-element
                ? <img className="slide-bg" src={slide.m.url} alt="" />
                : <div className="slide-bg" />}
              <div className="slide-media">
                {slide.m.kind === "image"
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={slide.m.url} alt={slide.m.caption} />
                  : <video src={slide.m.url} autoPlay playsInline controls={false}
                      onEnded={() => (count > 1 ? next() : undefined)} loop={count < 2} />}
              </div>
              {slide.m.caption && <p className="slide-caption">{slide.m.caption}</p>}
            </>
          ) : (
            <div className={`slide-wish w-${slide.w.color}`}>
              <span className="quote">“</span>
              <p>{slide.w.text}</p>
              <footer>— {slide.w.from || "With love"}</footer>
            </div>
          )}
        </div>
      )}

      {upcoming?.type === "media" && upcoming.m.kind === "video" && (
        <video key={upcoming.m.id} src={upcoming.m.url} preload="auto" muted playsInline className="preload" aria-hidden />
      )}

      <header className="show-title">
        Happy Birthday, <em>{settings.firstName}</em>
      </header>

      {count > 1 && (
        <>
          <button className="show-nav prev" onClick={prev} aria-label="Previous">‹</button>
          <button className="show-nav next" onClick={next} aria-label="Next">›</button>
          <div className="show-progress">
            {slides.map((_, k) => (
              <button key={k} className={k === idx ? "on" : ""} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`}>
                {k === idx && !paused && !(slide.type === "media" && slide.m.kind === "video") && (
                  <i key={idx} style={{ animationDuration: `${SLIDE_MS}ms` }} />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
