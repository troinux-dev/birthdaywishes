"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useBasePath } from "@/lib/links";
import { useBirthday, type MediaView } from "@/components/BirthdayProvider";
import { Backdrop } from "@/components/Decor";
import WishComposer from "@/components/WishComposer";
import ReactionBar from "@/components/ReactionBar";
import type { Wish } from "@/lib/types";

const SLIDE_MS = 7000; // how long a photo or message stays up

type Slide = { type: "media"; m: MediaView } | { type: "wish"; w: Wish };

export default function SlideshowPage() {
  const { ready, settings, media, wishes, phase, slug } = useBirthday();
  const memories = phase === "memories";
  const base = useBasePath(slug);
  const router = useRouter();

  // Sealed until the celebration day: the slideshow waits for the reveal (AC2.2).
  useEffect(() => {
    if (phase === "countdown") router.replace(base || "/");
  }, [phase, router, base]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [composing, setComposing] = useState(false);
  const [jumpToNewest, setJumpToNewest] = useState(false);
  const [touched, setTouched] = useState(0); // restarts the slide timer after someone reacts
  const visibleWishes = useMemo(() => wishes.filter((w) => !w.hidden), [wishes]);

  // Alternate photos/videos and messages.
  const slides = useMemo<Slide[]>(() => {
    const wishes = visibleWishes;
    const out: Slide[] = [];
    const n = Math.max(media.length, wishes.length);
    for (let k = 0; k < n; k++) {
      if (k < media.length) out.push({ type: "media", m: media[k] });
      if (k < wishes.length) out.push({ type: "wish", w: wishes[k] });
    }
    return out;
  }, [media, visibleWishes]);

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

  // Arriving from "Leave a wish" on the celebrate page (?new=1): jump to the newest wish.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("new")) {
      setJumpToNewest(true);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  // After a guest sends a wish, show it straight away.
  useEffect(() => {
    if (!jumpToNewest || !visibleWishes.length) return;
    const newest = visibleWishes[visibleWishes.length - 1];
    const k = slides.findIndex((sl) => sl.type === "wish" && sl.w.id === newest.id);
    if (k >= 0) { setI(k); setJumpToNewest(false); }
  }, [jumpToNewest, visibleWishes, slides]);

  // Auto-advance. Videos advance when they finish (see onEnded below).
  useEffect(() => {
    if (paused || composing || count < 2 || slide?.type === "media" && slide.m.kind === "video") return;
    const t = setTimeout(next, SLIDE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, paused, composing, count, slide?.type === "wish" ? slide.w.id : slide?.type === "media" ? slide.m.id : "", touched]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (composing || (e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, composing]);

  return (
    <main className={`stage show ${ready ? "is-ready" : ""}`}>
      <Backdrop />

      {ready && count === 0 && memories && (
        <div className="show-empty">
          <strong>No memories yet</strong>
          <span>Wishes for {settings.firstName || "this birthday"} are closed.</span>
        </div>
      )}

      {ready && count === 0 && !memories && (
        <button className="show-empty" onClick={() => setComposing(true)}>
          <strong>Be the first to leave a wish</strong>
          <span>Tap here to write a birthday message for {settings.firstName || "the birthday star"}. It appears on this screen straight away.</span>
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
                {slide.m.caption && <p className="slide-caption">{slide.m.caption}</p>}
                <ReactionBar target="media" item={slide.m} onReact={() => setTouched((t) => t + 1)} />
              </div>
            </>
          ) : (
            <div className="slide-wish-wrap">
              <div className={`slide-wish w-${slide.w.color}`}>
                <span className="quote">“</span>
                <p>{slide.w.text}</p>
                <footer>— {slide.w.from || "With love"}</footer>
              </div>
              <ReactionBar target="wish" item={slide.w} onReact={() => setTouched((t) => t + 1)} />
            </div>
          )}
        </div>
      )}

      {upcoming?.type === "media" && upcoming.m.kind === "video" && (
        <video key={upcoming.m.id} src={upcoming.m.url} preload="auto" muted playsInline className="preload" aria-hidden />
      )}

      <header className="show-title">
        {memories && <span className="memories-badge">Memories</span>}
        Happy Birthday, <em>{settings.firstName}</em>
      </header>

      {ready && !memories && (
        <button className="leave-wish" onClick={() => setComposing(true)}>
          <span aria-hidden>✍️</span> Leave a wish
        </button>
      )}
      {ready && memories && (
        <p className="leave-wish closed" role="note">
          <svg viewBox="0 0 24 24" aria-hidden><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          Wishes closed · react below
        </p>
      )}

      {composing && <WishComposer onClose={() => setComposing(false)} onSent={() => setJumpToNewest(true)} />}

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
