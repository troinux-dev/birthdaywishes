"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import LogoMark from "@/components/LogoMark";
import NotchMenu, { type MenuItem } from "./NotchMenu";
import { useAlertCount } from "./data";
import { supabase } from "@/lib/supabase";
import InstallPrompt from "./InstallPrompt";
import NotifyPrompt from "./NotifyPrompt";

export type DashTab = "home" | "cal" | "new" | "alerts" | "acct";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
export const todayKicker = (d = new Date()) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

/** The signed-in app: dark header, cream sheet, and the floating menu (v0.17.0). */
export default function AppShell({ tab, title, aside, children, requireAuth = true }: {
  tab: DashTab | null;
  title: React.ReactNode;
  /** Right side of the title row (e.g. Add a birthday). */
  aside?: React.ReactNode;
  children: React.ReactNode;
  requireAuth?: boolean;
}) {
  const { session, authReady } = useAuth();
  // Daily active users (#86): count this signed-in person once a day (the server keeps only a one-way code).
  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    const day = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Johannesburg" });
    try { if (localStorage.getItem("ww:active-day") === `${uid.slice(0, 8)}|${day}`) return; } catch { /* storage off: count anyway */ }
    supabase().rpc("touch_activity").then(({ error }) => {
      if (!error) try { localStorage.setItem("ww:active-day", `${uid.slice(0, 8)}|${day}`); } catch { /* ignore */ }
    });
  }, [uid]);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (requireAuth && authReady && !session) router.replace(`/?next=${encodeURIComponent(path)}`);
  }, [requireAuth, authReady, session, router, path]);
  // App look and feel on phones (v0.20.0): the browser colour matches the blue header.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const before = meta?.content;
    if (meta) meta.content = "#1A86D9";
    return () => { if (meta && before) meta.content = before; };
  }, []);

  // Header that shrinks on scroll (v0.20.0, #84): full at the top, a slim bar once the content scrolls.
  // Two thresholds (shrink past 40px, grow back under 8px) so it never flickers at one point.
  const sheet = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const el = sheet.current; if (!el) return;
    const on = () => setCompact((c) => (c ? el.scrollTop > 8 : el.scrollTop > 40));
    el.addEventListener("scroll", on, { passive: true }); on();
    return () => el.removeEventListener("scroll", on);
  }, []);

  return (
    // Every screen but Home is one centred column on a computer; its header lines up with that column (#110).
    <div className={`app${compact ? " compact" : ""}${tab === "home" ? "" : " narrow"}`}>
      <div className="app-glow" aria-hidden />
      <div className="app-scroll">
        <header className="app-head">
          <div className="app-top">
            <Link href="/" className="app-logo" aria-label="Wish Well home"><LogoMark size={36} /></Link>
            {session && <Avatar />}
          </div>
          <p className="app-kicker" suppressHydrationWarning>{todayKicker()}</p>
          <div className="app-title-row">
            <div className="app-title">{title}</div>
            {aside}
          </div>
        </header>
        <main className="app-sheet" ref={sheet}>{(!requireAuth || session) ? children : <p className="hint">Loading…</p>}</main>
      </div>
      {session && <DashMenu tab={tab} />}
      {session && <><InstallPrompt /><NotifyPrompt /></>}
    </div>
  );
}

export function Avatar({ size = 40 }: { size?: number }) {
  const { session } = useAuth();
  const name = (session?.user.user_metadata?.full_name as string | undefined) || session?.user.email || "?";
  return (
    <Link href="/account" className="app-avatar" style={{ width: size, height: size }} aria-label="Your account">
      {name.trim()[0]?.toUpperCase()}
    </Link>
  );
}

export function DashMenu({ tab }: { tab: DashTab | null }) {
  const alerts = useAlertCount();
  const items: MenuItem[] = [
    { key: "home", label: "Home", icon: "home", href: "/" },
    { key: "cal", label: "Calendar", icon: "calendar", href: "/calendar" },
    { key: "new", label: "New event", icon: "plus", href: "/new" },
    { key: "alerts", label: "Alerts", icon: "bell", href: "/alerts", badge: alerts },
    { key: "acct", label: "Account", icon: "user", href: "/account" },
  ];
  return <NotchMenu className="nm-dash" items={items} active={tab} label="Menu" />;
}
