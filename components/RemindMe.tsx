"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const key = (slug: string) => `ww:remind:${slug}`;

function b64ToBytes(b64: string): Uint8Array {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "hidden" | "idle" | "busy" | "on" | "ios" | "denied" | "error" | "closed";

/**
 * Guests' "Remind me" (no login): two browser notifications, when the wishes open on the big day
 * and when Memories begin. Shown after leaving a wish. Hidden when notifications aren't set up.
 */
export default function RemindMe({ slug, name }: { slug: string; name: string }) {
  const [state, setState] = useState<State>("hidden");
  useEffect(() => {
    if (!VAPID) return;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const standalone = (navigator as Navigator & { standalone?: boolean }).standalone || matchMedia("(display-mode: standalone)").matches;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) { setState(ios && !standalone ? "ios" : "hidden"); return; }
    if (Notification.permission === "denied") { setState("denied"); return; }
    try { setState(localStorage.getItem(key(slug)) ? "on" : "idle"); } catch { setState("idle"); }
  }, [slug]);

  const turnOn = async () => {
    setState("busy");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setState(perm === "denied" ? "denied" : "idle"); return; }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID) as BufferSource });
      const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const { data, error } = await supabase().rpc("remind_me", { p_slug: slug, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      if (error) throw error;
      if (data === "closed") { setState("closed"); return; }
      try { localStorage.setItem(key(slug), j.endpoint); } catch { /* private mode */ }
      setState("on");
    } catch { setState("error"); }
  };
  const turnOff = async () => {
    setState("busy");
    let endpoint = "";
    try { endpoint = localStorage.getItem(key(slug)) ?? ""; localStorage.removeItem(key(slug)); } catch { /* ignore */ }
    if (endpoint) await supabase().rpc("forget_me", { p_slug: slug, p_endpoint: endpoint });
    setState("idle");
  };

  if (state === "hidden") return null;
  return (
    <div className="remind-me" role="status">
      {state === "on" ? (
        <><span>🔔 We’ll remind you on {name}’s big day, and when the Memories are ready.</span>
          <button type="button" className="remind-link" onClick={turnOff}>Turn off</button></>
      ) : state === "ios" ? (
        <span>🔔 Want a reminder on the big day? On iPhone, tap <b>Share → Add to Home Screen</b>, open Wish Well from there, then tap Remind me.</span>
      ) : state === "denied" ? (
        <span>Notifications are blocked for this site. Allow them in your browser settings to get a reminder.</span>
      ) : state === "closed" ? (
        <span>This page’s celebration is over, so there’s nothing left to remind you about.</span>
      ) : (
        <><button type="button" className="remind-btn" disabled={state === "busy"} onClick={turnOn}>🔔 {state === "busy" ? "Turning on…" : "Remind me on the big day"}</button>
          <small>Two notifications, no account: when the wishes open, and when the Memories are ready.{state === "error" ? " That didn’t work, try again." : ""}</small></>
      )}
    </div>
  );
}
