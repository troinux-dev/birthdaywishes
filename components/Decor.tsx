"use client";

import { useEffect, useState } from "react";
import { fireConfetti } from "./Confetti";

export const BALLOON_COLORS = [
  { c: "#ff5d8f", l: "#ffc1d4", d: "#b8264f" },
  { c: "#ffc94a", l: "#fff1bf", d: "#c2840a" },
  { c: "#4fd1b0", l: "#c2f6e7", d: "#178a6e" },
  { c: "#5aa7ff", l: "#cfe5ff", d: "#215fbf" },
  { c: "#a77bff", l: "#e1d1ff", d: "#6236c9" },
  { c: "#ff8a5b", l: "#ffd6c2", d: "#bf4a22" },
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/* ───────────── Twinkling stars + glow backdrop ───────────── */

export function Backdrop() {
  const [stars, setStars] = useState<{ x: number; y: number; s: number; d: number }[]>([]);
  useEffect(() => {
    setStars(Array.from({ length: 70 }, () => ({ x: rand(0, 100), y: rand(0, 100), s: rand(1, 3), d: rand(0, 4) })));
  }, []);
  return (
    <div className="backdrop" aria-hidden>
      <div className="glow glow-a" />
      <div className="glow glow-b" />
      <div className="glow glow-c" />
      {stars.map((s, i) => (
        <span key={i} className="star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />
      ))}
    </div>
  );
}

/* ───────────── Bunting flags ───────────── */

function quad(t: number, p0: number[], p1: number[], p2: number[]) {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}

export function Bunting({ compact = false }: { compact?: boolean }) {
  const strands = [
    { p0: [-20, 4], p1: [260, 120], p2: [520, 8], n: 11, flag: 34, opacity: 1 },
    { p0: [480, 8], p1: [760, 120], p2: [1020, 4], n: 11, flag: 34, opacity: 1 },
    { p0: [-20, 0], p1: [500, 70], p2: [1020, 0], n: 22, flag: 22, opacity: 0.45 },
  ];
  return (
    <svg className={`bunting ${compact ? "compact" : ""}`} viewBox="0 0 1000 170" preserveAspectRatio="none" aria-hidden>
      {strands.map((st, si) => {
        const path = `M${st.p0[0]} ${st.p0[1]} Q${st.p1[0]} ${st.p1[1]} ${st.p2[0]} ${st.p2[1]}`;
        return (
          <g key={si} opacity={st.opacity} className={si === 2 ? "strand-back" : ""}>
            <path d={path} fill="none" stroke="rgba(255,240,210,.55)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            {Array.from({ length: st.n }, (_, i) => {
              const t = (i + 0.5) / st.n;
              const dt = 0.32 / st.n;
              const a = quad(t - dt, st.p0, st.p1, st.p2);
              const b = quad(t + dt, st.p0, st.p1, st.p2);
              const m = quad(t, st.p0, st.p1, st.p2);
              const col = BALLOON_COLORS[(i + si * 2) % BALLOON_COLORS.length];
              return (
                <g key={i} className="flag" style={{ animationDelay: `${(i % 5) * -0.6}s` }}>
                  <polygon points={`${a[0]},${a[1]} ${b[0]},${b[1]} ${m[0]},${m[1] + st.flag * 1.35}`} fill={col.c} />
                  <polygon points={`${a[0]},${a[1]} ${b[0]},${b[1]} ${m[0]},${m[1] + st.flag * 0.45}`} fill={col.l} opacity=".35" />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/* ───────────── Balloons (with photo balloons) ───────────── */

type B = { id: number; x: number; size: number; dur: number; delay: number; sway: number; color: number; front: boolean };

function BalloonShape({ color, id }: { color: number; id: number }) {
  const c = BALLOON_COLORS[color];
  return (
    <svg viewBox="0 0 100 124" className="balloon-svg">
      <defs>
        <radialGradient id={`bg${id}`} cx="34%" cy="28%" r="78%">
          <stop offset="0" stopColor={c.l} />
          <stop offset=".45" stopColor={c.c} />
          <stop offset="1" stopColor={c.d} />
        </radialGradient>
      </defs>
      <path d="M50 3 C79 3 97 27 97 53 C97 83 72 106 53 111 L47 111 C28 106 3 83 3 53 C3 27 21 3 50 3 Z" fill={`url(#bg${id})`} />
      <ellipse cx="31" cy="30" rx="8" ry="15" fill="#fff" opacity=".4" transform="rotate(-28 31 30)" />
      <path d="M44 121 L50 110 L56 121 Z" fill={c.d} />
    </svg>
  );
}

function PhotoBalloon({ src, color }: { src: string; color: number }) {
  const c = BALLOON_COLORS[color];
  return (
    <div className="photo-balloon">
      <div className="photo-balloon-body" style={{ borderColor: c.c, boxShadow: `0 0 0 3px ${c.l}55 inset, 0 18px 40px -12px ${c.d}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" draggable={false} />
        <span className="photo-balloon-shine" />
      </div>
      <svg viewBox="0 0 20 12" className="photo-balloon-knot"><path d="M4 12 L10 0 L16 12 Z" fill={c.d} /></svg>
    </div>
  );
}

export function Balloons({ images, count = 16 }: { images: string[]; count?: number }) {
  const [balloons, setBalloons] = useState<B[]>([]);
  const [gen, setGen] = useState<Record<number, number>>({});

  useEffect(() => {
    const arr: B[] = [];
    // Scale balloons with the screen so phones aren't swamped and big TVs feel full.
    const k = Math.min(1.35, Math.max(0.5, window.innerWidth / 1500));
    const n = window.innerWidth < 640 ? Math.round(count * 0.6) : count;
    for (let i = 0; i < n; i++) {
      const lane = i % 3; // 0 = left edge, 1 = right edge, 2 = background
      const front = lane !== 2;
      arr.push({
        id: i,
        x: lane === 0 ? rand(0, 22) : lane === 1 ? rand(74, 94) : rand(12, 84),
        size: (front ? rand(84, 130) : rand(46, 72)) * k,
        dur: front ? rand(16, 24) : rand(24, 34),
        delay: rand(0, 30),
        sway: rand(3, 5.5),
        color: i % BALLOON_COLORS.length,
        front,
      });
    }
    setBalloons(arr);
  }, [count]);

  let photo = 0;
  return (
    <div className="balloons" aria-hidden>
      {balloons.map((b) => {
        const g = gen[b.id] || 0;
        // Every other front balloon carries one of the uploaded photos.
        const img = images.length && b.front && b.id % 2 === 0 ? images[photo++ % images.length] : null;
        const size = img ? b.size * 1.25 : b.size;
        return (
          <div
            key={`${b.id}-${g}`}
            className={`balloon ${b.front ? "front" : "back"}`}
            style={{
              left: `${b.x}%`,
              width: size,
              ["--dur" as string]: `${b.dur}s`,
              ["--delay" as string]: g ? "0s" : `${-b.delay}s`,
              ["--sway" as string]: `${b.sway}s`,
              ["--h" as string]: `${size * 2.6}px`,
            }}
            onClick={(e) => {
              fireConfetti(e.clientX, e.clientY, 45);
              setGen((p) => ({ ...p, [b.id]: g + 1 }));
            }}
          >
            <div className="balloon-sway">
              {img ? <PhotoBalloon src={img} color={b.color} /> : <BalloonShape color={b.color} id={b.id * 100 + g} />}
              <svg className="balloon-string" viewBox="0 0 20 140" preserveAspectRatio="none">
                <path d="M10 0 C3 22 17 44 10 70 S3 116 10 140" />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}
