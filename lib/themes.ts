// The theme library: 44 party themes in 9 groups (lib/themes.generated.ts, made by `npm run themes`).
// A theme changes only the look of a page: colours, fonts, decorations, balloons and confetti.
// It never touches the page's details (name, dates, tagline, photos, wishes, link).
//
// "classic" themes (Midnight Gold, Sky Sprint, Sunset Pop) keep their hand-written CSS in globals.css.
// "library" themes are drawn from tokens: ThemeProvider sets them as CSS variables on <html>.
// To add a theme: add it to scripts/themes/data.py, run `npm run themes`, and add its id to the
// birthdays_theme_check constraint in supabase/schema.sql.

import { THEME_DATA, THEME_GROUPS } from "./themes.generated";

export type BalloonColor = { c: string; l: string; d: string };
export type BalloonFinish = "matte" | "metallic" | "pastel" | "neon" | "outline";
export type FontSpec = { family: string; weight: string; style: string; transform: string; spacing: string };
export type ThemeGroupId = (typeof THEME_GROUPS)[number]["id"];

export type ThemeTokens = {
  base: string; bg: string; fg: string; muted: string; accent: string; eyebrow: string; name: string;
  ctaBg: string; ctaFg: string; ctaBorder: string | null;
  display: FontSpec; nameFont: FontSpec; body: string; displaySize: number; displayScale: number;
  stroke: string | null; shadow: string | null; nameStroke: string | null; nameShadow: string | null;
  ground: string | null;
};

export type Theme = {
  id: string;
  name: string;
  group: ThemeGroupId;
  kind: "classic" | "library";
  blurb: string;
  /** Lettering, e.g. "Playfair Display · Great Vibes" */
  fonts: string;
  /** Four colours for the picker */
  swatch: string[];
  /** Suggested tagline: {age} and {first} are filled in. Only ever applied when the admin chooses to. */
  tagline: string;
  balloons: BalloonColor[];
  finish: BalloonFinish;
  /** Library themes: the swaying flag bunting (in `flags`) instead of the static top band. */
  bunting: boolean;
  balloonOutline?: string | null;
  flags: string[];
  confetti: string[];
  t: ThemeTokens;
  art: { band: string; stickers: string[] } | null;
  preview: { tv: string; phone: string };
  fontCss: string[];
  og: { bg: string; title: string; titleShadow: string; text: string; accent: string; font: "serif" | "cartoon" };
};

export type ThemeOptions = { teamA?: string; teamB?: string };

// Classic themes keep their original, hand-tuned balloons, bunting and share card.
const CLASSIC: Record<string, Pick<Theme, "balloons" | "flags" | "confetti" | "og">> = {
  midnight: {
    balloons: [
      { c: "#ff5d8f", l: "#ffc1d4", d: "#b8264f" }, { c: "#ffc94a", l: "#fff1bf", d: "#c2840a" },
      { c: "#4fd1b0", l: "#c2f6e7", d: "#178a6e" }, { c: "#5aa7ff", l: "#cfe5ff", d: "#215fbf" },
      { c: "#a77bff", l: "#e1d1ff", d: "#6236c9" }, { c: "#ff8a5b", l: "#ffd6c2", d: "#bf4a22" },
    ],
    flags: ["#ff5d8f", "#ffc94a", "#4fd1b0", "#5aa7ff", "#a77bff", "#ff8a5b"],
    confetti: ["#ff5d8f", "#ffc94a", "#4fd1b0", "#5aa7ff", "#a77bff", "#ff8a5b", "#fff3d6"],
    og: { bg: "radial-gradient(120% 90% at 20% 30%, #6b1f52 0%, #241a55 45%, #140f2b 100%)", title: "#f5cf7a", titleShadow: "0 6px 0 rgba(120,60,10,0.45)", text: "#fff6e4", accent: "#f5cf7a", font: "serif" },
  },
  sky: {
    balloons: [
      { c: "#ffffff", l: "#ffffff", d: "#b9d3ff" }, { c: "#2f80ff", l: "#a9ccff", d: "#0b3fb8" },
      { c: "#7fc4ff", l: "#e3f3ff", d: "#2f80d0" }, { c: "#0b2a7a", l: "#5a7fd6", d: "#051447" },
      { c: "#e9f3ff", l: "#ffffff", d: "#a8c6ee" }, { c: "#4aa3ff", l: "#c8e4ff", d: "#1559b8" },
    ],
    flags: ["#ffffff", "#0b2a7a", "#7fc4ff", "#ffffff", "#2f80ff", "#e9f3ff"],
    confetti: ["#ffffff", "#ffffff", "#7fc4ff", "#2f80ff", "#0b2a7a", "#cfe6ff"],
    og: { bg: "linear-gradient(160deg, #3d8bff 0%, #1f6fff 45%, #0a47d6 100%)", title: "#ffffff", titleShadow: "6px 6px 0 #0b2a7a", text: "#ffffff", accent: "#0b2a7a", font: "cartoon" },
  },
  sunset: {
    balloons: [
      { c: "#ff7a59", l: "#ffc9b8", d: "#c2421f" }, { c: "#ffb86b", l: "#ffe4c2", d: "#c97a1c" },
      { c: "#ff4f7b", l: "#ffb8ca", d: "#b31d47" }, { c: "#c45ad8", l: "#ecc4f5", d: "#7e2392" },
      { c: "#ffd29d", l: "#fff1dc", d: "#d19a4e" }, { c: "#ff9f80", l: "#ffd8cc", d: "#c9603e" },
    ],
    flags: ["#ff7a59", "#ffd29d", "#ff4f7b", "#c45ad8", "#ffb86b", "#ff9f80"],
    confetti: ["#ff7a59", "#ffd29d", "#ff4f7b", "#c45ad8", "#ffb86b", "#fff1dc"],
    og: { bg: "linear-gradient(170deg, #ff9a6b 0%, #d9456f 40%, #6a1f63 75%, #3b1240 100%)", title: "#ffe3b8", titleShadow: "0 6px 0 rgba(90,20,40,0.5)", text: "#fff3e6", accent: "#ffd29d", font: "serif" },
  },
};

type Raw = (typeof THEME_DATA)[number] & { ogFont: "serif" | "cartoon" };

function build(r: Raw): Theme {
  const classic = CLASSIC[r.id];
  const t = r.t as unknown as ThemeTokens;
  return {
    id: r.id, name: r.name, group: r.group as ThemeGroupId, kind: r.kind as Theme["kind"], blurb: r.blurb, fonts: r.fonts,
    swatch: [...r.swatch], tagline: r.tagline,
    balloons: classic?.balloons ?? r.balloons.map((b) => ({ ...b })),
    finish: r.finish as BalloonFinish, balloonOutline: r.balloonOutline,
    bunting: classic ? true : r.bunting,
    flags: classic?.flags ?? [...r.flags],
    confetti: classic?.confetti ?? [...r.confetti],
    t,
    art: r.art ? { band: r.art.band, stickers: [...r.art.stickers] } : null,
    preview: { ...r.preview }, fontCss: [...r.fontCss],
    og: classic?.og ?? {
      bg: `linear-gradient(160deg, ${t.base} 0%, ${t.base} 55%, ${t.ctaBg} 160%)`,
      title: t.accent, titleShadow: t.shadow ? t.shadow.replace(/0\.0(\d)em/g, (_, d) => `${Number(d) + 2}px`) : "none",
      text: t.fg, accent: t.eyebrow, font: r.ogFont,
    },
  };
}

export const THEMES: Theme[] = (THEME_DATA as unknown as Raw[]).map(build);
export const GROUPS = THEME_GROUPS.map((g) => ({ ...g, themes: THEMES.filter((t) => t.group === g.id) }));
export const THEME_IDS = THEMES.map((t) => t.id);
export const DEFAULT_THEME = THEMES[0];
export const themeById = (id?: string | null): Theme => THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
export const groupName = (id: string) => THEME_GROUPS.find((g) => g.id === id)?.name ?? id;

/** The suggested tagline for this page. Never applied unless the admin taps "Use this tagline". */
export const suggestedTagline = (t: Theme, firstName: string, age: number) =>
  t.tagline.replaceAll("{age}", String(age)).replaceAll("{first}", firstName);

/** Sports Bar team colours: one default set per category, and any two custom colours. */
export const TEAM_PRESETS = [
  { id: "boys", name: "Boys", a: "#D62828", b: "#1E4FD6" },
  { id: "girls", name: "Girls", a: "#E0569B", b: "#7B4FD6" },
  { id: "ladies", name: "Ladies", a: "#C9708A", b: "#C9A24B" },
  { id: "gentlemen", name: "Gentlemen", a: "#007A4D", b: "#FFB612" },
] as const;

/** A theme with any per-page options applied (today: Sports Bar team colours). */
const luminance = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k).toString(16).padStart(2, "0")).join("");
};
const tint = (hex: string, k: number) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0")).join("");
};

export function withOptions(theme: Theme, opts?: ThemeOptions | null): Theme {
  if (theme.id !== "sports-bar" || !opts?.teamA || !opts?.teamB) return theme;
  const a = opts.teamA, b = opts.teamB;
  // Text on the navy background needs a bright colour: the brighter team colour, else white.
  const bright = luminance(a) >= luminance(b) ? a : b;
  const accent = luminance(bright) > 0.18 ? bright : "#FFFFFF";
  return {
    ...theme,
    swatch: [theme.swatch[0], a, b, "#FFFFFF"],
    balloons: [a, b, "#ffffff"].map((c) => ({ c, l: tint(c, 0.55), d: shade(c, 0.65) })),
    flags: [a, b], confetti: [a, b, "#ffffff"],
    t: { ...theme.t, eyebrow: accent, name: accent, ctaBg: b, ctaFg: luminance(b) > 0.4 ? theme.t.base : "#FFFFFF" },
  };
}

/** Loads a theme's web fonts (self-hosted under /themes/fonts) once. */
export function loadThemeFonts(theme: Theme) {
  if (typeof document === "undefined") return;
  for (const href of theme.fontCss) {
    if (document.querySelector(`link[data-theme-font="${href}"]`)) continue;
    const link = document.createElement("link");
    link.rel = "stylesheet"; link.href = href; link.dataset.themeFont = href;
    document.head.appendChild(link);
  }
}

/** CSS variables for a library theme (also used by the picker's preview). */
export function themeVars(theme: Theme): Record<string, string> {
  const t = theme.t;
  return {
    "--t-base": t.base, "--t-bg": t.bg, "--t-fg": t.fg, "--t-muted": t.muted, "--t-accent": t.accent, "--t-eyebrow": t.eyebrow,
    "--t-name": t.name, "--t-cta-bg": t.ctaBg, "--t-cta-fg": t.ctaFg, "--t-cta-border": t.ctaBorder ? `3px solid ${t.ctaBorder}` : "0",
    "--t-display": t.display.family, "--t-display-w": t.display.weight, "--t-display-st": t.display.style,
    "--t-display-tr": t.display.transform, "--t-display-ls": t.display.spacing,
    "--t-name-font": t.nameFont.family, "--t-name-w": t.nameFont.weight, "--t-name-st": t.nameFont.style,
    "--t-name-tr": t.nameFont.transform, "--t-name-ls": t.nameFont.spacing,
    "--t-body": t.body, "--t-hb-k": String(t.displayScale),
    "--t-stroke": t.stroke ?? "0 transparent", "--t-shadow": t.shadow ?? "none",
    "--t-name-stroke": t.nameStroke ?? "0 transparent", "--t-name-shadow": t.nameShadow ?? "none",
    "--t-ground": t.ground ?? "transparent",
  };
}
