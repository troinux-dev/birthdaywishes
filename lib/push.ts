"use client";
/** Web push helpers shared by guests' Remind me and owners' device notifications (v0.17.0). */
import { supabase } from "./supabase";

export const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const ENDPOINT_KEY = "ww:push-endpoint";

export function b64ToBytes(b64: string): Uint8Array {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
export const standalone = () => typeof window !== "undefined" &&
  (matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
export const isIOSDevice = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
export const pushSupported = () => typeof window !== "undefined" && !!VAPID && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export type DeviceState = "unsupported" | "ios-install" | "denied" | "on" | "off";
/** Whether this device can get, or already gets, the owner's notifications. */
export function deviceState(): DeviceState {
  if (!VAPID) return "unsupported";
  if (!pushSupported()) return isIOSDevice() && !standalone() ? "ios-install" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  try { if (Notification.permission === "granted" && localStorage.getItem(ENDPOINT_KEY)) return "on"; } catch { /* ignore */ }
  return "off";
}

/** Ask permission (only ever from a tap) and subscribe this browser. */
export async function subscribe(): Promise<PushSubscriptionJSON & { endpoint: string; keys: { p256dh: string; auth: string } } | "denied" | "default"> {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "denied" : "default";
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID) as BufferSource });
  return sub.toJSON() as PushSubscriptionJSON & { endpoint: string; keys: { p256dh: string; auth: string } };
}

/** Owner: turn notifications on for this device. */
export async function deviceOn(): Promise<DeviceState | "error"> {
  try {
    const s = await subscribe();
    if (s === "denied") return "denied";
    if (s === "default") return "off";
    const { data, error } = await supabase().rpc("push_on", { p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth });
    if (error || data !== "ok") return "error";
    try { localStorage.setItem(ENDPOINT_KEY, s.endpoint); } catch { /* ignore */ }
    window.dispatchEvent(new Event("ww:push"));
    return "on";
  } catch { return "error"; }
}

/** Owner: stop notifications on this device (guests' Remind me on the same browser keeps working). */
export async function deviceOff(): Promise<DeviceState> {
  let endpoint = "";
  try { endpoint = localStorage.getItem(ENDPOINT_KEY) ?? ""; localStorage.removeItem(ENDPOINT_KEY); } catch { /* ignore */ }
  if (endpoint) await supabase().rpc("push_off", { p_endpoint: endpoint }).then(() => null, () => null);
  window.dispatchEvent(new Event("ww:push"));
  return "off";
}

/** Gentle prompts: at most one per visit, each asked once ever on this device. */
export const CARD_THIS_VISIT = "ww:card-this-visit";
export function claimCard(): boolean {
  try { if (sessionStorage.getItem(CARD_THIS_VISIT)) return false; sessionStorage.setItem(CARD_THIS_VISIT, "1"); } catch { /* fine */ }
  return true;
}

/** Guests: the browser left a wish on this page (set by WishComposer), and whether reminders are on. */
export const wishedKey = (slug: string) => `ww:wished:${slug}`;
export const remindKey = (slug: string) => `ww:remind:${slug}`;

/** Guest: turn on the two notifications for one page (big day, Memories). No account. */
export async function guestRemind(slug: string): Promise<"on" | "closed" | "denied" | "default" | "error"> {
  try {
    const s = await subscribe();
    if (s === "denied" || s === "default") return s;
    const { data, error } = await supabase().rpc("remind_me", { p_slug: slug, p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth });
    if (error) return "error";
    if (data === "closed") return "closed";
    try { localStorage.setItem(remindKey(slug), s.endpoint); } catch { /* private mode */ }
    window.dispatchEvent(new Event("ww:remind"));
    return "on";
  } catch { return "error"; }
}

/** Ask again every 5 days until it's turned on (owners' and guests' notification cards). */
export const REASK_MS = 5 * 86400_000;
export function dueToAsk(key: string): boolean {
  try { return Date.now() - Number(localStorage.getItem(key) || 0) >= REASK_MS; } catch { return false; }
}
export function markAsked(key: string) { try { localStorage.setItem(key, String(Date.now())); } catch { /* ignore */ } }
