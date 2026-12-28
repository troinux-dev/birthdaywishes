"use client";
/**
 * App look and feel on phones (v0.20.0, board 30). Browsers only allow full screen after a touch,
 * so on touch phones the first touch anywhere turns it on (the touch still does what it was for).
 * If the person turns it off themselves, it stays off until they turn it on again.
 */
const OFF = "ww:fs-off";
const isOff = () => { try { return localStorage.getItem(OFF) === "1"; } catch { return false; } };
const setOff = (v: boolean) => { try { if (v) localStorage.setItem(OFF, "1"); else localStorage.removeItem(OFF); } catch { /* private mode */ } };

export const fullscreenSupported = () => typeof document !== "undefined" && !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
const installed = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches
  || (navigator as Navigator & { standalone?: boolean }).standalone === true;
/** A phone or tablet browser (not a computer, not the installed app). */
export const phoneBrowser = () => typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches && !matchMedia("(pointer: fine)").matches && !installed();

export function enterFullscreen() {
  if (document.fullscreenElement || !fullscreenSupported()) return;
  // "show" keeps the phone's own status bar (time, battery) while the browser's address bar and
  // menus go away. Browsers that don't know the option still go full screen.
  document.documentElement.requestFullscreen({ navigationUI: "show" }).catch(() => {});
}
/** The Fullscreen buttons (More menu, guest controls, F key): the person's own choice wins. */
export function toggleFullscreen() {
  if (document.fullscreenElement) { setOff(true); document.exitFullscreen().catch(() => {}); }
  else { setOff(false); enterFullscreen(); }
}
/** Should the first touch turn full screen on right now? */
export const autoFullscreenArmed = () => phoneBrowser() && fullscreenSupported() && !isOff() && !document.fullscreenElement;
