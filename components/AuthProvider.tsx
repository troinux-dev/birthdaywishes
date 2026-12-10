"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { GOOGLE_AUTH_ENABLED, isConfigured, supabase } from "@/lib/supabase";

type Ctx = { session: Session | null; isAdmin: boolean; authReady: boolean; recovery: boolean; clearRecovery: () => void };
const AuthCtx = createContext<Ctx>({ session: null, isAdmin: false, authReady: false, recovery: false, clearRecovery: () => {} });
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (!isConfigured) { setAuthReady(true); return; }
    const sb = supabase();
    const apply = async (s: Session | null) => {
      setSession(s);
      if (s) {
        const { data } = await sb.rpc("is_admin");
        setIsAdmin(data === true);
      } else setIsAdmin(false);
      setAuthReady(true);
    };
    sb.auth.getSession().then(({ data }) => apply(data.session));
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      // Defer so we don't call Supabase inside its own auth callback.
      setTimeout(() => apply(s), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <AuthCtx.Provider value={{ session, isAdmin, authReady, recovery, clearRecovery: () => setRecovery(false) }}>
      {children}
    </AuthCtx.Provider>
  );
}

/** Email + password sign-in, with Google ready but switched off. */
export function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div>
      <form
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setMsg(null);
          const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
          setBusy(false);
          if (error) setMsg(error.message);
        }}
      >
        <label>Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>Password
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {msg && <p className="errors">{msg}</p>}
        <button type="submit" className="add-btn wide" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <button
          type="button"
          className="link-btn"
          onClick={async () => {
            if (!email.trim()) { setMsg("Type your email first, then click “Forgot password”."); return; }
            const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
            setMsg(error ? error.message : "Check your inbox for a reset link.");
          }}
        >Forgot password?</button>
      </form>

      <div className="divider"><span>or</span></div>
      <button
        type="button"
        className="google-btn"
        disabled={!GOOGLE_AUTH_ENABLED}
        title={GOOGLE_AUTH_ENABLED ? "" : "Google sign-in is turned off for now"}
        onClick={() => supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } })}
      >
        <svg viewBox="0 0 24 24" aria-hidden><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" /></svg>
        Continue with Google{!GOOGLE_AUTH_ENABLED && <em>coming soon</em>}
      </button>
    </div>
  );
}

export function NewPasswordForm() {
  const { clearRecovery } = useAuth();
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <form
      className="auth-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const { error } = await supabase().auth.updateUser({ password });
        if (error) setMsg(error.message);
        else clearRecovery();
      }}
    >
      <label>New password
        <input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {msg && <p className="errors">{msg}</p>}
      <button type="submit" className="add-btn wide">Save new password</button>
    </form>
  );
}
