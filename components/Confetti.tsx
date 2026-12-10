"use client";

import { useEffect, useRef } from "react";
import { themeById } from "@/lib/themes";


type Detail = { x?: number; y?: number; amount?: number; cannons?: boolean };

export function fireConfetti(x?: number, y?: number, amount = 70) {
  window.dispatchEvent(new CustomEvent<Detail>("confetti", { detail: { x, y, amount } }));
}
export function fireCannons() {
  window.dispatchEvent(new CustomEvent<Detail>("confetti", { detail: { cannons: true } }));
}

type P = {
  x: number; y: number; vx: number; vy: number; rot: number; vr: number;
  w: number; h: number; color: string; round: boolean; life: number; tilt: number;
};

export default function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf = 0;
    const parts: P[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const spawn = (x: number, y: number, n: number, angle: number, spread: number, speed: [number, number]) => {
      const COLORS = themeById(document.documentElement.dataset.theme).confetti;
      for (let i = 0; i < n; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const s = speed[0] + Math.random() * (speed[1] - speed[0]);
        parts.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
          w: 6 + Math.random() * 6, h: 8 + Math.random() * 10,
          color: COLORS[(Math.random() * COLORS.length) | 0],
          round: Math.random() < 0.25, life: 260 + Math.random() * 120, tilt: Math.random() * 10,
        });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vy += 0.18; p.vx *= 0.985; p.vy *= 0.985;
        p.tilt += 0.08;
        p.x += p.vx + Math.sin(p.tilt) * 0.6; p.y += p.vy; p.rot += p.vr; p.life--;
        if (p.y > H + 30 || p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.globalAlpha = Math.min(1, p.life / 60);
        ctx.fillStyle = p.color;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      raf = parts.length ? requestAnimationFrame(tick) : 0;
    };

    const onConfetti = (e: Event) => {
      const d = (e as CustomEvent<Detail>).detail || {};
      const k = reduce ? 0.25 : 1;
      if (d.cannons) {
        spawn(0, H, 110 * k, -Math.PI / 3, 0.6, [12, 24]);
        spawn(W, H, 110 * k, (-2 * Math.PI) / 3, 0.6, [12, 24]);
      } else {
        spawn(d.x ?? W / 2, d.y ?? H / 2, (d.amount ?? 70) * k, -Math.PI / 2, Math.PI * 2, [3, 11]);
      }
    };
    window.addEventListener("confetti", onConfetti);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("confetti", onConfetti);
    };
  }, []);

  return <canvas ref={ref} className="confetti-canvas" aria-hidden />;
}
