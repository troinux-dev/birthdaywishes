"use client";

import { useEffect, useRef, useState } from "react";

export type Unit = "day" | "week" | "month";
const GRID = "rgba(255,255,255,.08)";
const MUTED = "rgba(255,255,255,.6)";

/** Width of an element, kept up to date. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function bucketLabel(iso: string, unit: Unit, long = false) {
  const d = new Date(iso);
  if (unit === "month") return d.toLocaleDateString(undefined, long ? { month: "long", year: "numeric" } : { month: "short" });
  const s = d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return unit === "week" && long ? `Week of ${s}` : s;
}

/** Round axis: a step of 1, 2, 5 × 10ⁿ, about four steps to the top. */
function axis(v: number) {
  const raw = Math.max(1, v) / 4;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
  const top = Math.max(step, Math.ceil(v / step) * step);
  return { max: top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step)) };
}

type Tip = { x: number; y: number; title: string; lines: { color?: string; text: string }[] } | null;

function Tooltip({ tip, w }: { tip: Tip; w: number }) {
  if (!tip) return null;
  const left = Math.min(Math.max(tip.x - 80, 0), Math.max(0, w - 160));
  return (
    <div className="adm-chart-tip" style={{ left, top: Math.max(0, tip.y - 12) }} role="status">
      <small>{tip.title}</small>
      {tip.lines.map((l, i) => <b key={i}>{l.color && <i style={{ background: l.color }} />}{l.text}</b>)}
    </div>
  );
}

/** One series of counts per time bucket, as bars. Hover (or tap) a bar for its value. */
export function BarChart({ data, unit, color, noun, height = 220 }: {
  data: { t: string; n: number }[]; unit: Unit; color: string; noun: [string, string]; height?: number;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hi, setHi] = useState<number | null>(null);
  const pl = 36, pr = 8, pt = 10, pb = 24;
  const iw = Math.max(0, w - pl - pr), ih = height - pt - pb;
  const { max, ticks } = axis(Math.max(0, ...data.map((d) => d.n)));
  const bw = data.length ? iw / data.length : 0;
  const every = Math.max(1, Math.ceil(data.length / Math.max(1, Math.floor(iw / 44))));
  const y = (v: number) => pt + ih - (ih * v) / max;
  const tip: Tip = hi === null || !data[hi] ? null : {
    x: pl + hi * bw + bw / 2, y: y(data[hi].n) - 40, title: bucketLabel(data[hi].t, unit, true),
    lines: [{ text: `${data[hi].n} ${data[hi].n === 1 ? noun[0] : noun[1]}` }],
  };
  return (
    <div className="adm-chart" ref={ref} onMouseLeave={() => setHi(null)}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label={`${noun[1]} per ${unit}`}>
          {ticks.map((v) => (
            <g key={v}><line x1={pl} x2={w - pr} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={pl - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill={MUTED}>{v}</text></g>
          ))}
          {data.map((d, i) => {
            const bwid = Math.max(2, Math.min(28, bw * 0.6)), x = pl + i * bw + (bw - bwid) / 2, top = y(d.n), r = Math.min(4, bwid / 2);
            return (
              <g key={d.t}>
                {d.n > 0 && (
                  <path d={`M${x} ${pt + ih}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bwid - r}Q${x + bwid} ${top} ${x + bwid} ${top + r}V${pt + ih}Z`}
                    fill={color} opacity={hi === null || hi === i ? 1 : 0.45} />
                )}
                {i % every === 0 && <text x={pl + i * bw + bw / 2} y={height - 6} textAnchor="middle" fontSize="11" fill={MUTED}>{bucketLabel(d.t, unit)}</text>}
                <rect x={pl + i * bw} y={pt} width={bw} height={ih} fill="transparent"
                  onMouseEnter={() => setHi(i)} onClick={() => setHi(i)} />
              </g>
            );
          })}
        </svg>
      )}
      <Tooltip tip={tip} w={w} />
    </div>
  );
}

/** Two or more series over time, as lines with end labels and a crosshair tooltip. */
export function LineChart({ labels, unit, series, noun, height = 220 }: {
  labels: string[]; unit: Unit; series: { name: string; color: string; values: number[] }[]; noun: string; height?: number;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hi, setHi] = useState<number | null>(null);
  const pl = 40, pr = 78, pt = 30, pb = 24;
  const iw = Math.max(0, w - pl - pr), ih = height - pt - pb;
  const { max, ticks } = axis(Math.max(0, ...series.flatMap((s) => s.values)));
  const n = labels.length;
  const x = (i: number) => pl + (n <= 1 ? iw / 2 : (i * iw) / (n - 1));
  const y = (v: number) => pt + ih - (ih * v) / max;
  const every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 44))));
  // End labels: keep them at least 14px apart.
  const ends = series.map((s) => ({ s, y: y(s.values[n - 1] ?? 0) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
  const tip: Tip = hi === null ? null : {
    x: x(hi), y: pt + 6, title: bucketLabel(labels[hi], unit, true),
    lines: series.map((s) => ({ color: s.color, text: `${s.values[hi]} ${s.name.toLowerCase()}` })),
  };
  return (
    <div className="adm-chart" ref={ref} onMouseLeave={() => setHi(null)}>
      {w > 0 && n > 0 && (
        <svg width={w} height={height} role="img" aria-label={`${series.map((s) => s.name).join(" and ")} ${noun} over time`}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left - pl) / Math.max(1, iw)) * (n - 1));
            setHi(Math.min(n - 1, Math.max(0, i)));
          }}
          onClick={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            setHi(Math.min(n - 1, Math.max(0, Math.round(((e.clientX - r.left - pl) / Math.max(1, iw)) * (n - 1)))));
          }}>
          {series.map((s, k) => (
            <g key={s.name} transform={`translate(${pl + k * 90},4)`}>
              <rect width="14" height="3" y="6" rx="1.5" fill={s.color} />
              <text x="20" y="11" fontSize="12" fill={MUTED}>{s.name}</text>
            </g>
          ))}
          {ticks.map((v) => (
            <g key={v}><line x1={pl} x2={w - pr} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={pl - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill={MUTED}>{v}</text></g>
          ))}
          {labels.map((t, i) => i % every === 0 && (
            <text key={t} x={x(i)} y={height - 6} textAnchor="middle" fontSize="11" fill={MUTED}>{bucketLabel(t, unit)}</text>
          ))}
          {hi !== null && <line x1={x(hi)} x2={x(hi)} y1={pt} y2={pt + ih} stroke="rgba(255,255,255,.3)" />}
          {series.map((s) => (
            <g key={s.name}>
              <path d={s.values.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" />
              {hi !== null && <circle cx={x(hi)} cy={y(s.values[hi])} r="4" fill={s.color} stroke="#0c0c0f" strokeWidth="2" />}
              <circle cx={x(n - 1)} cy={y(s.values[n - 1] ?? 0)} r="5" fill={s.color} stroke="#0c0c0f" strokeWidth="2" />
            </g>
          ))}
          {ends.map(({ s, y: ly }) => (
            <text key={s.name} x={x(n - 1) + 10} y={ly + 4} fontSize="12" fontWeight="700" fill="#fff">{s.values[n - 1] ?? 0} {s.name.toLowerCase()}</text>
          ))}
        </svg>
      )}
      <Tooltip tip={tip} w={w} />
    </div>
  );
}
