"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

/**
 * "Continue with Google" using Google's own sign-in popup (Google Identity Services).
 * The popup runs on this site's address, so Google shows our domain (or our verified app name)
 * instead of the Supabase project address. Google hands us an ID token, which Supabase verifies.
 * If the Client ID isn't set or Google's script can't load, it falls back to the redirect flow.
 */
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const GSI_SRC = "https://accounts.google.com/gsi/client";

type Gsi = {
  accounts: { id: {
    initialize: (o: Record<string, unknown>) => void;
    renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
  } };
};
declare global { interface Window { google?: Gsi } }

let gsiLoad: Promise<Gsi> | null = null;
function loadGsi(): Promise<Gsi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  gsiLoad ??= new Promise<Gsi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GSI_SRC; s.async = true; s.defer = true;
    s.onload = () => (window.google?.accounts?.id ? resolve(window.google) : reject(new Error("gsi")));
    s.onerror = () => { gsiLoad = null; reject(new Error("gsi")); };
    document.head.appendChild(s);
    setTimeout(() => reject(new Error("gsi timeout")), 8000);
  });
  return gsiLoad;
}

/** A random nonce: Google gets its SHA-256, Supabase gets the original and checks they match. */
async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

export default function GoogleButton({ icon, redirectTo, onError, text = "continue_with" }: {
  icon: React.ReactNode; redirectTo: string; onError: (m: string) => void; text?: "continue_with" | "signin_with" | "signup_with";
}) {
  const box = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"loading" | "popup" | "redirect">(CLIENT_ID ? "loading" : "redirect");

  useEffect(() => {
    if (!CLIENT_ID) return;
    let live = true;
    (async () => {
      try {
        const [gsi, nonce] = await Promise.all([loadGsi(), makeNonce()]);
        if (!live || !box.current) return;
        gsi.accounts.id.initialize({
          client_id: CLIENT_ID,
          nonce: nonce.hashed,
          ux_mode: "popup",
          use_fedcm_for_button: true,
          callback: async ({ credential }: { credential: string }) => {
            const { error } = await supabase().auth.signInWithIdToken({ provider: "google", token: credential, nonce: nonce.raw });
            if (error) onError(error.message);
          },
        });
        const width = Math.min(400, Math.max(200, Math.round(box.current.getBoundingClientRect().width)));
        gsi.accounts.id.renderButton(box.current, {
          type: "standard", theme: "outline", size: "large", shape: "pill", text, logo_alignment: "center", width,
        });
        setMode("popup");
      } catch {
        if (live) setMode("redirect");
      }
    })();
    return () => { live = false; };
  }, [onError, text]);

  if (mode === "redirect") {
    return (
      <button
        type="button"
        className="google-btn"
        onClick={async () => {
          const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
          if (error) onError(error.message);
        }}
      >
        {icon}Continue with Google
      </button>
    );
  }
  return <div ref={box} className={`gsi-box ${mode === "loading" ? "is-loading" : ""}`} aria-busy={mode === "loading"} />;
}
