"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { useCanManage } from "./AuthProvider";
import { ROOT_DOMAIN, useBasePath } from "@/lib/links";
import ReportSheet from "./ReportSheet";
import ShareSheet from "./ShareSheet";
import LogoMark from "./LogoMark";
import { shareUrl } from "@/lib/links";
import { siteOrigin } from "@/lib/site";


function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

export default function Controls() {
  const path = usePathname();
  const router = useRouter();
  const { editorOpen, setEditorOpen, slug, phase, birthday } = useBirthday();
  const counting = phase === "countdown"; // no slideshow until the reveal
  const isAdmin = useCanManage(birthday?.id);
  const base = useBasePath(slug);
  const PAGES = useMemo(() => (counting ? [base || "/"] : [base || "/", `${base}/wishes`]), [base, counting]);
  const [idle, setIdle] = useState(false);
  const [isFs, setIsFs] = useState(false);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [share, setShare] = useState(false);
  const idx = path.endsWith("/wishes") ? 1 : 0;

  // Hide controls + cursor after 3s without movement, for a clean fullscreen display.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const wake = () => { setIdle(false); clearTimeout(t); t = setTimeout(() => setIdle(true), 3000); };
    wake();
    const evs = ["mousemove", "mousedown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      clearTimeout(t);
      evs.forEach((e) => window.removeEventListener(e, wake));
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("is-idle", idle && !editorOpen);
  }, [idle, editorOpen]);

  // Keyboard: F fullscreen · E customize · ←/→ switch page
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey) return;
      if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "e" || e.key === "E") setEditorOpen(!editorOpen);
      // On page 1 the right arrow starts the slideshow; page 2 uses arrows for slides.
      else if (e.key === "ArrowRight" && idx === 0 && PAGES[1]) router.push(PAGES[1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, router, editorOpen, setEditorOpen, PAGES]);

  return (
    <>
    {report && <ReportSheet slug={slug} onClose={() => setReport(false)} />}
    {share && birthday && <ShareSheet name={birthday.firstName} url={shareUrl(birthday.slug)} slug={birthday.slug} phase={phase} onClose={() => setShare(false)} />}
    {!isAdmin && phase !== "memories" && (
      <a className="start-own" href={`${siteOrigin()}/?start=1`}>
        <span className="start-own-logo" aria-hidden><LogoMark size={26} /></span>Start your own Wish Well
      </a>
    )}
    <nav className="dock" aria-label="Site controls">
      <div className="dock-pages">
        {PAGES.map((p, i) => (
          <Link key={p} href={p} className={`dock-dot ${i === idx ? "on" : ""}`} aria-label={i === 0 ? "Celebration" : "Slideshow"}>
            <span>{i === 0 ? (counting ? "Countdown" : "Celebrate") : "Slideshow"}</span>
          </Link>
        ))}
      </div>
      <span className="dock-sep" />
      <button className="dock-btn" title="Invite friends" aria-label="Invite friends" onClick={() => setShare(true)}>
        <svg viewBox="0 0 24 24"><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
        <span>Invite</span>
      </button>
      <button
        className="dock-btn"
        title="Customize (E)"
        onClick={() => {
          // Logins live on the main domain; from a birthday subdomain, edit it there.
          if (!isAdmin && base === "" && ROOT_DOMAIN) window.location.href = `https://${ROOT_DOMAIN}/b/${slug}`;
          else setEditorOpen(true);
        }}
      >
        {isAdmin ? (
          <svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" /></svg>
        ) : (
          <svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
        )}
        <span>{isAdmin ? "Customize" : "Sign in"}</span>
      </button>
      <button className="dock-btn icon" onClick={toggleFullscreen} title="Fullscreen (F)" aria-label="Toggle fullscreen">
        {isFs ? (
          <svg viewBox="0 0 24 24"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" /></svg>
        ) : (
          <svg viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>
        )}
      </button>
      {!isAdmin && (
        <div className="dock-more">
          <button className="dock-btn icon" aria-label="More" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg>
          </button>
          {menu && (
            <div className="dock-menu" role="menu">
              <button role="menuitem" onClick={() => { setMenu(false); setReport(true); }}>
                <svg viewBox="0 0 24 24"><path d="M5 21V4m0 0h11l-2 4 2 4H5" /></svg>Report this page
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
    </>
  );
}
