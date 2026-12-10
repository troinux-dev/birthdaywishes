"use client";

import { createContext, useContext, useEffect } from "react";
import { DEFAULT_THEME, themeById, type Theme } from "@/lib/themes";

const ThemeCtx = createContext<Theme>(DEFAULT_THEME);
export const useTheme = () => useContext(ThemeCtx);

/** Provides the theme to JS-drawn decor and sets <html data-theme> for the CSS tokens. */
export function ThemeProvider({ id, children }: { id?: string | null; children: React.ReactNode }) {
  const theme = themeById(id);
  useEffect(() => {
    document.documentElement.dataset.theme = theme.id;
    return () => { delete document.documentElement.dataset.theme; };
  }, [theme.id]);
  return <ThemeCtx.Provider value={theme}>{children}</ThemeCtx.Provider>;
}
