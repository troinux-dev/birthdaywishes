// Visual themes for birthday sites. Colours/fonts that CSS needs live in globals.css under
// [data-theme="<id>"]; the palettes here drive JS-drawn pieces (balloons, bunting, confetti, share card).
// To add a theme: add it here, add a [data-theme] block in globals.css, and add the id to the
// birthdays_theme_check constraint in supabase/schema.sql.

export type BalloonColor = { c: string; l: string; d: string };

export type Theme = {
  id: "midnight" | "sky" | "sunset";
  name: string;
  blurb: string;
  /** Small preview swatches for the picker: background, accent, text */
  swatch: [string, string, string];
  balloons: BalloonColor[];
  flags: string[];
  confetti: string[];
  og: { bg: string; title: string; titleShadow: string; text: string; accent: string; font: "serif" | "cartoon" };
};

export const THEMES: Theme[] = [
  {
    id: "midnight",
    name: "Midnight Gold",
    blurb: "Night sky, gold lettering, candy balloons",
    swatch: ["#140f2b", "#f5cf7a", "#ff5d8f"],
    balloons: [
      { c: "#ff5d8f", l: "#ffc1d4", d: "#b8264f" },
      { c: "#ffc94a", l: "#fff1bf", d: "#c2840a" },
      { c: "#4fd1b0", l: "#c2f6e7", d: "#178a6e" },
      { c: "#5aa7ff", l: "#cfe5ff", d: "#215fbf" },
      { c: "#a77bff", l: "#e1d1ff", d: "#6236c9" },
      { c: "#ff8a5b", l: "#ffd6c2", d: "#bf4a22" },
    ],
    flags: ["#ff5d8f", "#ffc94a", "#4fd1b0", "#5aa7ff", "#a77bff", "#ff8a5b"],
    confetti: ["#ff5d8f", "#ffc94a", "#4fd1b0", "#5aa7ff", "#a77bff", "#ff8a5b", "#fff3d6"],
    og: { bg: "radial-gradient(120% 90% at 20% 30%, #6b1f52 0%, #241a55 45%, #140f2b 100%)", title: "#f5cf7a", titleShadow: "0 6px 0 rgba(120,60,10,0.45)", text: "#fff6e4", accent: "#f5cf7a", font: "serif" },
  },
  {
    id: "sky",
    name: "Sky Sprint",
    blurb: "Blue & white cartoon: clouds, speed lines, comic letters",
    swatch: ["#1f6fff", "#ffffff", "#0b2a7a"],
    balloons: [
      { c: "#ffffff", l: "#ffffff", d: "#b9d3ff" },
      { c: "#2f80ff", l: "#a9ccff", d: "#0b3fb8" },
      { c: "#7fc4ff", l: "#e3f3ff", d: "#2f80d0" },
      { c: "#0b2a7a", l: "#5a7fd6", d: "#051447" },
      { c: "#e9f3ff", l: "#ffffff", d: "#a8c6ee" },
      { c: "#4aa3ff", l: "#c8e4ff", d: "#1559b8" },
    ],
    flags: ["#ffffff", "#0b2a7a", "#7fc4ff", "#ffffff", "#2f80ff", "#e9f3ff"],
    confetti: ["#ffffff", "#ffffff", "#7fc4ff", "#2f80ff", "#0b2a7a", "#cfe6ff"],
    og: { bg: "linear-gradient(160deg, #3d8bff 0%, #1f6fff 45%, #0a47d6 100%)", title: "#ffffff", titleShadow: "6px 6px 0 #0b2a7a", text: "#ffffff", accent: "#0b2a7a", font: "cartoon" },
  },
  {
    id: "sunset",
    name: "Sunset Pop",
    blurb: "Warm coral, peach and plum, golden hour glow",
    swatch: ["#3b1240", "#ff7a59", "#ffd29d"],
    balloons: [
      { c: "#ff7a59", l: "#ffc9b8", d: "#c2421f" },
      { c: "#ffb86b", l: "#ffe4c2", d: "#c97a1c" },
      { c: "#ff4f7b", l: "#ffb8ca", d: "#b31d47" },
      { c: "#c45ad8", l: "#ecc4f5", d: "#7e2392" },
      { c: "#ffd29d", l: "#fff1dc", d: "#d19a4e" },
      { c: "#ff9f80", l: "#ffd8cc", d: "#c9603e" },
    ],
    flags: ["#ff7a59", "#ffd29d", "#ff4f7b", "#c45ad8", "#ffb86b", "#ff9f80"],
    confetti: ["#ff7a59", "#ffd29d", "#ff4f7b", "#c45ad8", "#ffb86b", "#fff1dc"],
    og: { bg: "linear-gradient(170deg, #ff9a6b 0%, #d9456f 40%, #6a1f63 75%, #3b1240 100%)", title: "#ffe3b8", titleShadow: "0 6px 0 rgba(90,20,40,0.5)", text: "#fff3e6", accent: "#ffd29d", font: "serif" },
  },
];

export const DEFAULT_THEME = THEMES[0];
export const themeById = (id?: string | null): Theme => THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
