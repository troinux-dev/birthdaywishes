"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { authSettings, isConfigured, supabase, type AuthSettings } from "@/lib/supabase";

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

/** Can the signed-in person change this page? Its owner and admins can; the database checks the same. */
export function useCanManage(birthdayId: string | undefined) {
  const { session, isAdmin } = useAuth();
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    let live = true;
    if (!session || !birthdayId || isAdmin) { setOwner(false); return; }
    supabase().rpc("can_manage_birthday", { p_birthday_id: birthdayId }).then(({ data }) => live && setOwner(data === true));
    return () => { live = false; };
  }, [session, birthdayId, isAdmin]);
  return isAdmin || owner;
}

export function useAuthSettings() {
  const [s, setS] = useState<AuthSettings | null>(null);
  useEffect(() => { authSettings().then(setS); }, []);
  return s;
}

/** Where verification and Google links come back to: whatever address the app is running on. */
const home = (q = "") => `${window.location.origin}/${q}`;

const GOOGLE_ICON = (
  <svg viewBox="0 0 24 24" aria-hidden><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" /></svg>
);

function friendly(message: string) {
  if (/invalid login credentials/i.test(message)) return "That email and password don’t match. Check them, or use “Forgot password”.";
  if (/rate limit|too many/i.test(message)) return "Too many emails were sent just now. Please wait a minute and try again.";
  if (/password should be/i.test(message)) return "Use a password of at least 8 characters.";
  return message;
}

/** Create account / sign in: Google (when it's on in Supabase) or email + password with verification. */
export function SignInForm({ initial = "signin", heading = false, verified = false }: { initial?: "signin" | "create"; heading?: boolean; verified?: boolean }) {
  const settings = useAuthSettings();
  const [tab, setTab] = useState<"signin" | "create">(initial);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [unverified, setUnverified] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [emailChosen, setEmailChosen] = useState(false);

  const canCreate = settings?.signUp !== false;
  const creating = tab === "create" && canCreate;

  // Email fields stay tucked away behind "Continue with email" unless Google is off (then email is the only way).
  const emailOpen = emailChosen || settings?.google === false || unverified;
  const switchMode = (t: "signin" | "create") => { setTab(t); setMsg(null); setInfo(null); setUnverified(false); };

  if (sentTo) return <CheckInbox email={sentTo} onRestart={() => { setSentTo(null); setTab("create"); }} />;

  return (
    <div className="auth-ui">
      {heading && (
        <>
          <h2>{verified ? "Email verified" : creating ? "Create your account" : "Welcome back"}</h2>
          <p className="hint">{verified ? "Sign in to make your first birthday page."
            : creating ? "Make birthday pages for the people you love. Guests never need an account."
            : "Sign in to make and manage your birthday pages."}</p>
        </>
      )}
      {settings?.google && (
        <>
          <button
            type="button"
            className="google-btn"
            onClick={async () => {
              const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: home() } });
              if (error) setMsg(friendly(error.message));
            }}
          >
            {GOOGLE_ICON}Continue with Google
          </button>
          {emailOpen && <div className="divider"><span>or with email</span></div>}
        </>
      )}

      {!emailOpen ? (
        <>
          <button type="button" className="email-btn" onClick={() => setEmailChosen(true)}>
            <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>
            Continue with email
          </button>
          {msg && <p className="errors">{msg}</p>}
          {info && <p className="notice-ok">{info}</p>}
          <p className="auth-note center">By continuing, you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>
        </>
      ) : (
      <>
      {canCreate && (
        <div className="auth-tabs" role="tablist" aria-label="Account">
          <button type="button" role="tab" aria-selected={creating} onClick={() => switchMode("create")}>Create account</button>
          <button type="button" role="tab" aria-selected={!creating} onClick={() => switchMode("signin")}>Sign in</button>
        </div>
      )}
      <form
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setMsg(null); setInfo(null); setUnverified(false);
          const sb = supabase();
          const mail = email.trim();
          if (creating) {
            const { data, error } = await sb.auth.signUp({
              email: mail, password,
              options: { emailRedirectTo: home("?welcome=1"), data: { full_name: name.trim() } },
            });
            setBusy(false);
            if (error) { setMsg(friendly(error.message)); return; }
            // An email that already has an account comes back with no identities (Supabase hides which).
            if (data.user && data.user.identities?.length === 0) {
              setTab("signin");
              setInfo("That email already has an account. Sign in, or continue with Google if you used it before.");
              return;
            }
            setSentTo(mail);
          } else {
            const { error } = await sb.auth.signInWithPassword({ email: mail, password });
            setBusy(false);
            if (error) {
              if (/email not confirmed/i.test(error.message)) setUnverified(true);
              else setMsg(friendly(error.message));
            }
          }
        }}
      >
        {creating && (
          <label>Your name
            <input autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        )}
        <label>Email
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>Password
          <input type="password" autoComplete={creating ? "new-password" : "current-password"} minLength={creating ? 8 : undefined} required value={password} onChange={(e) => setPassword(e.target.value)} />
          {creating && <small className="field-hint">At least 8 characters</small>}
        </label>
        {info && <p className="notice-ok">{info}</p>}
        {unverified && (
          <div className="errors">
            <strong>Verify your email first.</strong> Open the link we sent to {email.trim()}.{" "}
            <ResendButton email={email.trim()} />
          </div>
        )}
        {msg && <p className="errors">{msg}</p>}
        <button type="submit" className="add-btn wide" disabled={busy}>
          {busy ? (creating ? "Creating…" : "Signing in…") : creating ? "Create account" : "Sign in"}
        </button>
        {creating ? (
          <p className="auth-note">We’ll email you a link to verify your address. You can sign in once it’s verified.
            By creating an account you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.</p>
        ) : (
          <button
            type="button"
            className="link-btn"
            onClick={async () => {
              if (!email.trim()) { setMsg("Type your email first, then click “Forgot password”."); return; }
              const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: home() });
              setMsg(null);
              if (error) setMsg(friendly(error.message)); else setInfo("Check your inbox for a reset link.");
            }}
          >Forgot password?</button>
        )}
      </form>
      </>
      )}
      {!emailOpen && canCreate && (
        <p className="auth-switch">
          {creating ? <>Already have an account? <button type="button" className="link-btn inline" onClick={() => switchMode("signin")}>Sign in</button></>
            : <>New here? <button type="button" className="link-btn inline" onClick={() => switchMode("create")}>Create an account</button></>}
        </p>
      )}
    </div>
  );
}

function ResendButton({ email, wait = 0 }: { email: string; wait?: number }) {
  const [left, setLeft] = useState(wait);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <>
      <button
        type="button"
        className="link-btn inline"
        disabled={left > 0}
        onClick={async () => {
          const { error } = await supabase().auth.resend({ type: "signup", email, options: { emailRedirectTo: home("?welcome=1") } });
          setNote(error ? friendly(error.message) : "Sent. Check your inbox.");
          setLeft(60);
        }}
      >
        {left > 0 ? `Resend email in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "Resend email"}
      </button>
      {note && <span className="resend-note" role="status"> {note}</span>}
    </>
  );
}

function CheckInbox({ email, onRestart }: { email: string; onRestart: () => void }) {
  const gmail = /@(gmail|googlemail)\.com$/i.test(email);
  return (
    <div className="inbox">
      <svg className="inbox-art" viewBox="0 0 120 100" aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round">
        <rect x="8" y="22" width="104" height="70" rx="12" stroke="#9B6BFF" strokeWidth="6" />
        <path d="M12 28 L60 62 L108 28" stroke="#4DA3FF" strokeWidth="6" />
        <path d="M60 4 l4.7 9.5 10.5 1.5 -7.6 7.4 1.8 10.4 -9.4 -4.9 -9.4 4.9 1.8 -10.4 -7.6 -7.4 10.5 -1.5 z" stroke="#FFC94A" strokeWidth="5" fill="#000" />
      </svg>
      <h2>Check your inbox</h2>
      <p>We sent a verification link to<br /><strong>{email}</strong></p>
      <p className="hint">Open it on any device to verify your email. Then you can sign in.</p>
      {gmail && <a className="add-btn wide" href="https://mail.google.com/mail/u/0/#search/Birthday+Wishes" target="_blank" rel="noreferrer">Open Gmail</a>}
      <p className="inbox-resend"><ResendButton email={email} wait={60} /></p>
      <p className="inbox-help"><strong>Can’t find it?</strong> Check Spam or Promotions for an email about confirming your Wish Well account.</p>
      <button type="button" className="link-btn" onClick={onRestart}>Wrong email? Start again</button>
    </div>
  );
}

/** Small "who am I" chip with sign out. */
export function AccountChip() {
  const { session, isAdmin } = useAuth();
  if (!session) return null;
  const email = session.user.email ?? "";
  const via = session.user.app_metadata?.provider === "google" ? "Google" : "email";
  return (
    <div className="account-chip">
      <span className="account-avatar" aria-hidden>{(email[0] ?? "?").toUpperCase()}</span>
      <span className="account-who"><b>{email}</b><small>{isAdmin ? `Admin · ${via}` : `Signed in with ${via}`}</small></span>
      <button type="button" onClick={() => supabase().auth.signOut()}>Sign out</button>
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
