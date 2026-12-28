"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import LogoMark from "@/components/LogoMark";
import NotchMenu, { type MenuItem } from "./NotchMenu";
import { useAlertCount } from "./data";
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
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (requireAuth && authReady && !session) router.replace(`/?next=${encodeURIComponent(path)}`);
  }, [requireAuth, authReady, session, router, path]);
  // App look and feel on phones (v0.20.0): the page itself scrolls, so mobile browsers tuck their bars away
  // as you scroll, and the browser colour matches the blue header.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("doc-scroll");
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const before = meta?.content;
    if (meta) meta.content = "#1A86D9";
    return () => { html.classList.remove("doc-scroll"); if (meta && before) meta.content = before; };
  }, []);

  return (
    <div className="app">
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
        <main className="app-sheet">{(!requireAuth || session) ? children : <p className="hint">Loading…</p>}</main>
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
