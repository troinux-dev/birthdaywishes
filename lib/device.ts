"use client";
/**
 * Guest view counting (v0.17.0-dev.9).
 *
 * A page view is sent with two one-way digests; the server salts both with the page id again:
 *  - traits: things that are the same in a normal and a private window on one device
 *    (browser, screen, time zone, languages, graphics chip, cores…). Nothing from storage or cookies.
 *  - local: a random id kept in this browser, so a device still matches after it changes network.
 * The server matches on either one, so each device counts once per page, private browsing included.
 */
import { supabase, isConfigured } from "./supabase";

const LOCAL_KEY = "ww:device";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function gpu(): string {
  try {
    const gl = document.createElement("canvas").getContext("webgl") as WebGLRenderingContext | null;
    if (!gl) return "";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return ext ? `${gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)}|${gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}` : String(gl.getParameter(gl.RENDERER));
  } catch { return ""; }
}

/** The stable traits of this device and browser, as one string. Exported for tests. */
export function traits(): string {
  const n = navigator as Navigator & { deviceMemory?: number };
  const s = window.screen;
  const [w, h] = [s.width, s.height].sort((a, b) => a - b); // same either way round
  return JSON.stringify([
    n.userAgent, n.platform, [...(n.languages ?? [n.language])].join(","),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    w, h, s.colorDepth, Math.round((window.devicePixelRatio || 1) * 100),
    n.hardwareConcurrency ?? 0, n.maxTouchPoints ?? 0, n.deviceMemory ?? 0, gpu(),
  ]);
}

function localId(): string | null {
  try {
    let id = localStorage.getItem(LOCAL_KEY);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(LOCAL_KEY, id); }
    return id;
  } catch { return null; }
}

/** Count this device as a guest of the page (once per browser session; the owner is never counted). */
export async function recordView(slug: string) {
  if (!isConfigured || typeof window === "undefined" || !crypto?.subtle) return;
  const once = `ww:viewed:${slug}`;
  try { if (sessionStorage.getItem(once)) return; sessionStorage.setItem(once, "1"); } catch { /* fine */ }
  try {
    const local = localId();
    const [t, l] = await Promise.all([sha256(traits()), local ? sha256(local) : Promise.resolve(null)]);
    await supabase().rpc("record_view", { p_slug: slug, p_traits: t, p_local: l });
  } catch { /* counting must never break the page */ }
}
