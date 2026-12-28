"use client";

import { useEffect, useState } from "react";
import { fireConfetti } from "./Confetti";
import { useTheme } from "./ThemeContext";
import type { BalloonColor, BalloonFinish } from "@/lib/themes";
import { TEAM_ART } from "@/lib/themes.generated";

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/* ───────────── Twinkling stars + glow backdrop ───────────── */

export function Backdrop() {
  const theme = useTheme();
  const [stars, setStars] = useState<{ x: number; y: number; s: number; d: number }[]>([]);
  useEffect(() => {
    setStars(Array.from({ length: 70 }, () => ({ x: rand(0, 100), y: rand(0, 100), s: rand(1, 3), d: rand(0, 4) })));
  }, []);
  if (theme.kind === "library") return <ThemeArt />;
  return (
    <div className="backdrop" aria-hidden>
      <div className="glow glow-a" />
      <div className="glow glow-b" />
      <div className="glow glow-c" />
      {theme.id === "sky" && <SkyLayer />}
      {theme.id !== "sky" && stars.map((s, i) => (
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
  const theme = useTheme();
  if (!theme.bunting) return null; // these library themes keep their signature band (ThemeArt)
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
              const fill = theme.flags[(i + si * 2) % theme.flags.length];
              return (
                <g key={i} className="flag" style={{ animationDelay: `${(i % 5) * -0.6}s` }}>
                  <polygon points={`${a[0]},${a[1]} ${b[0]},${b[1]} ${m[0]},${m[1] + st.flag * 1.35}`} fill={fill} />
                  <polygon points={`${a[0]},${a[1]} ${b[0]},${b[1]} ${m[0]},${m[1] + st.flag * 0.45}`} fill="#fff" opacity=".18" />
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

const BODY = "M50 3 C79 3 97 27 97 53 C97 83 72 106 53 111 L47 111 C28 106 3 83 3 53 C3 27 21 3 50 3 Z";

/** One balloon in the theme's finish: matte (soft gradient), metallic, pastel, neon or comic outline. */
function BalloonShape({ c, id, finish, outline }: { c: BalloonColor; id: number; finish: BalloonFinish; outline?: string | null }) {
  if (finish === "neon") {
    return (
      <svg viewBox="0 0 100 124" className="balloon-svg neon" style={{ filter: `drop-shadow(0 0 6px ${c.c}) drop-shadow(0 0 14px ${c.c})` }}>
        <path d={BODY} fill="#0b0b14" stroke={c.c} strokeWidth="5" />
        <ellipse cx="31" cy="30" rx="6" ry="12" fill={c.c} opacity=".35" transform="rotate(-28 31 30)" />
        <path d="M44 121 L50 110 L56 121 Z" fill={c.c} />
      </svg>
    );
  }
  const stops = finish === "metallic"
    ? [["0", "#ffffff"], [".18", c.l], [".5", c.c], [".82", c.d], ["1", c.c]]
    : finish === "pastel" ? [["0", "#ffffff"], [".4", c.l], ["1", c.c]]
    : [["0", c.l], [".45", c.c], ["1", c.d]];
  const stroke = finish === "outline" ? (outline ?? "#111") : finish === "pastel" ? "#ffffff" : undefined;
  return (
    <svg viewBox="0 0 100 124" className={`balloon-svg ${finish}`}>
      <defs>
        <radialGradient id={`bg${id}`} cx="34%" cy="28%" r="78%">
          {stops.map(([o, col]) => <stop key={o} offset={o} stopColor={col} />)}
        </radialGradient>
      </defs>
      <path d={BODY} fill={finish === "outline" ? c.c : `url(#bg${id})`} stroke={stroke} strokeWidth={stroke ? (finish === "outline" ? 5 : 3) : undefined} />
      <ellipse cx="31" cy="30" rx="8" ry="15" fill="#fff" opacity={finish === "metallic" ? ".75" : ".4"} transform="rotate(-28 31 30)" />
      {finish === "metallic" && <ellipse cx="70" cy="78" rx="5" ry="10" fill="#fff" opacity=".22" transform="rotate(-28 70 78)" />}
      <path d="M44 121 L50 110 L56 121 Z" fill={finish === "outline" ? (outline ?? c.d) : c.d} />
    </svg>
  );
}

function PhotoBalloon({ src, c, finish, outline }: { src: string; c: BalloonColor; finish: BalloonFinish; outline?: string | null }) {
  const ring = finish === "neon" ? `0 0 0 2px #0b0b14 inset, 0 0 18px ${c.c}, 0 0 34px ${c.c}`
    : finish === "outline" ? `0 0 0 4px ${outline ?? "#111"}, 0 18px 40px -12px ${c.d}`
    : finish === "metallic" ? `0 0 0 3px #ffffffaa inset, 0 0 0 2px ${c.d}, 0 18px 40px -12px ${c.d}`
    : `0 0 0 3px ${c.l}55 inset, 0 18px 40px -12px ${c.d}`;
  return (
    <div className="photo-balloon">
      <div className="photo-balloon-body" style={{ borderColor: c.c, boxShadow: ring }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" draggable={false} />
        <span className="photo-balloon-shine" />
      </div>
      <svg viewBox="0 0 20 12" className="photo-balloon-knot"><path d="M4 12 L10 0 L16 12 Z" fill={c.d} /></svg>
    </div>
  );
}

export function Balloons({ images, count = 16 }: { images: string[]; count?: number }) {
  const theme = useTheme();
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
        color: i,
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
              {img
                ? <PhotoBalloon src={img} c={theme.balloons[b.color % theme.balloons.length]} finish={theme.finish} outline={theme.balloonOutline} />
                : <BalloonShape c={theme.balloons[b.color % theme.balloons.length]} id={b.id * 100 + g} finish={theme.finish} outline={theme.balloonOutline} />}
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

/* ───────────── Sky Sprint: clouds + speed lines ───────────── */

function Cloud({ w }: { w: number }) {
  return (
    <svg viewBox="0 0 200 90" width={w} className="cloud-svg">
      <path d="M30 80 C8 80 4 56 24 50 C20 30 44 20 58 32 C66 10 104 6 114 30 C128 16 158 22 158 46 C182 44 194 64 180 78 C176 80 170 80 166 80 Z" />
    </svg>
  );
}

function SkyLayer() {
  const [items, setItems] = useState<{ clouds: { y: number; w: number; d: number; delay: number }[]; lines: { y: number; w: number; d: number; delay: number }[] }>({ clouds: [], lines: [] });
  useEffect(() => {
    setItems({
      // Clouds stay in the top and bottom bands so they never sit behind the text.
      clouds: Array.from({ length: 7 }, (_, i) => ({
        y: i % 2 ? rand(3, 16) : rand(76, 90),
        w: rand(140, 300) * Math.min(1, Math.max(0.45, window.innerWidth / 1400)),
        d: rand(40, 80), delay: -rand(0, 80) - i,
      })),
      lines: Array.from({ length: 14 }, () => ({ y: rand(5, 95), w: rand(80, 260), d: rand(1.4, 3.2), delay: -rand(0, 3) })),
    });
  }, []);
  return (
    <div className="sky-layer">
      <div className="sky-burst" />
      {items.clouds.map((c, i) => (
        <div key={i} className="cloud" style={{ top: `${c.y}%`, animationDuration: `${c.d}s`, animationDelay: `${c.delay}s` }}>
          <Cloud w={c.w} />
        </div>
      ))}
      {items.lines.map((l, i) => (
        <span key={i} className="speed-line" style={{ top: `${l.y}%`, width: l.w, animationDuration: `${l.d}s`, animationDelay: `${l.delay}s` }} />
      ))}
    </div>
  );
}

/* ───────────── Library themes: band, illustrations, ground ───────────── */

/** The theme's own decoration: a repeating band along the top, three illustrations and an optional ground strip. */
export function ThemeArt() {
  const theme = useTheme();
  const art = theme.art;
  return (
    <div className={`backdrop theme-art ${theme.bunting ? "has-bunting" : ""}`} aria-hidden>
      {theme.t.ground && <div className="theme-ground" />}
      {art && !theme.bunting && (theme.id === "sports-bar"
        ? <Pennants a={theme.balloons[0].c} b={theme.balloons[1].c} />
        : <div className="theme-band" style={{ backgroundImage: `url(${art.band})` }} />)}
      {art?.stickers.map((src, i) => {
        const team = theme.id === "sports-bar" && TEAM_ART[src.replace(/^.*\/(\w+)-sports-bar\.svg$/, "$1")];
        return team
          // safe: TEAM_ART is built-in SVG from this repo and the colours come from the theme definition, never from user input
          ? <svg key={src + i} className={`theme-sticker s${i}`} viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: team.replaceAll("{a1}", theme.balloons[0].c).replaceAll("{a2}", theme.balloons[1].c) }} />
          // eslint-disable-next-line @next/next/no-img-element
          : <img key={src + i} className={`theme-sticker s${i}`} src={src} alt="" draggable={false} />;
      })}
    </div>
  );
}

function Pennants({ a, b }: { a: string; b: string }) {
  return (
    <svg className="theme-band" width="100%" aria-hidden>
      <defs>
        <pattern id="pennants" x="0" y="0" width="30" height="400" patternUnits="userSpaceOnUse">
          <path d="M0 3 h30" stroke="#ddd" strokeWidth="1.5" />
          <path d="M3 4 l12 0 l-6 20z" fill={a} />
          <path d="M17 4 l12 0 l-6 20z" fill={b} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#pennants)" />
    </svg>
  );
}
