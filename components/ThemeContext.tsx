"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { DEFAULT_THEME, loadThemeFonts, themeById, themeVars, withOptions, type Theme, type ThemeOptions } from "@/lib/themes";

const ThemeCtx = createContext<Theme>(DEFAULT_THEME);
export const useTheme = () => useContext(ThemeCtx);

/**
 * Provides the theme to JS-drawn decor and styles the page:
 * <html data-theme="<id>" data-tkind="classic|library">, plus CSS variables for library themes.
 * Changing theme only swaps these; nothing about the page's details is read or written here.
 */
export function ThemeProvider({ id, options, children }: { id?: string | null; options?: ThemeOptions | null; children: React.ReactNode }) {
  const teamA = options?.teamA, teamB = options?.teamB;
  const theme = useMemo(() => withOptions(themeById(id), { teamA, teamB }), [id, teamA, teamB]);
  useEffect(() => {
    const html = document.documentElement;
    loadThemeFonts(theme);
    html.classList.add("theme-switching");
    html.dataset.theme = theme.id;
    html.dataset.tkind = theme.kind;
    const vars = theme.kind === "library" ? themeVars(theme) : {};
    for (const [k, v] of Object.entries(vars)) html.style.setProperty(k, v);
    const t = setTimeout(() => html.classList.remove("theme-switching"), 350);
    return () => {
      clearTimeout(t);
      for (const k of Object.keys(vars)) html.style.removeProperty(k);
      delete html.dataset.theme;
      delete html.dataset.tkind;
    };
  }, [theme]);
  return <ThemeCtx.Provider value={theme}>{children}</ThemeCtx.Provider>;
}
