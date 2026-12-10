"use client";

import { THEMES } from "@/lib/themes";

const PREVIEW_FONT: Record<string, React.CSSProperties> = {
  midnight: { fontFamily: "'Fraunces Variable', serif", fontStyle: "italic", fontWeight: 800 },
  sky: { fontFamily: "'Luckiest Guy', sans-serif", WebkitTextStroke: "1px #0b2a7a", textShadow: "2px 2px 0 #0b2a7a" },
  sunset: { fontFamily: "'Fraunces Variable', serif", fontStyle: "italic", fontWeight: 800 },
};

export default function ThemePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div className="theme-grid" role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={value === t.id}
          className={`theme-card ${value === t.id ? "on" : ""}`}
          onClick={() => onChange(t.id)}
        >
          <span className="theme-prev" style={{ background: t.og.bg }}>
            <b style={{ color: t.og.title, ...PREVIEW_FONT[t.id] }}>Hooray!</b>
            {t.balloons.slice(0, 3).map((c, i) => (
              <i key={i} style={{ background: c.c, right: 8 + i * 11, boxShadow: t.id === "sky" ? "0 0 0 1.5px #0b2a7a" : undefined }} />
            ))}
          </span>
          <strong>{t.name}</strong>
          <small>{t.blurb}</small>
        </button>
      ))}
    </div>
  );
}
