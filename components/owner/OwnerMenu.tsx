"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useBirthday } from "../BirthdayProvider";
import NotchMenu, { SubItem, SubMenu, type MenuItem } from "../app/NotchMenu";
import { Icon } from "../app/icons";
import ShareSheet from "../ShareSheet";
import TransferSheet from "./TransferSheet";
import WishComposer from "../WishComposer";
import { DetailsSheet, MediaSheet, ThemeSheet, WishesSheet } from "./OwnerSheets";
import { shareUrl, useBasePath } from "@/lib/links";
import { siteOrigin } from "@/lib/site";
import { supabase } from "@/lib/supabase";

type Sub = "live" | "cust" | "more" | null;
type Pop = "details" | "theme" | "media" | "wish" | "wishes" | "invite" | "transfer" | null;

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
const flag = (k: string) => { try { return !!localStorage.getItem(k); } catch { return false; } };

/**
 * The owner's menu on their own birthday page (v0.17.0): Home · Live · Customize · Invite · More.
 * Guests never see it: they keep today's page and dock.
 */
export default function OwnerMenu() {
  const { birthday, slug, truePhase, previewReveal, setPreviewReveal, media, wishCount, setEditorOpen, editorOpen } = useBirthday();
  const path = usePathname();
  const router = useRouter();
  const base = useBasePath(slug);
  const [sub, setSub] = useState<Sub>(null);
  const [pop, setPop] = useState<Pop>(null);
  const [created, setCreated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [, bump] = useState(0);
  const onSlides = path.endsWith("/wishes");

  // Just created: say it's live and open Customize with the next steps.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has("created") && birthday) {
      setCreated(true); setSub("cust");
      setToast(`${birthday.firstName}’s page is live`);
      setTimeout(() => setToast(null), 3500);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [birthday]);

  // Idle 3 s: hide the cursor (and, on desktop, this menu) for a clean full-screen display.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const wake = () => { document.body.classList.remove("is-idle"); clearTimeout(t); t = setTimeout(() => document.body.classList.add("is-idle"), 3000); };
    wake();
    const evs = ["mousemove", "mousedown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, wake)); document.body.classList.remove("is-idle"); };
  }, []);
  useEffect(() => { document.body.classList.toggle("menu-busy", !!sub || !!pop || editorOpen); }, [sub, pop, editorOpen]);
  useEffect(() => { document.body.classList.add("owner-menu"); return () => document.body.classList.remove("owner-menu"); }, []);

  // Same shortcuts as before: F fullscreen · E all settings · → slideshow.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey) return;
      if (e.key === "f" || e.key === "F") toggleFullscreen();
      else if (e.key === "e" || e.key === "E") setEditorOpen(!editorOpen);
      else if (e.key === "ArrowRight" && !onSlides && truePhase !== "countdown") router.push(`${base}/wishes`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSlides, truePhase, router, base, editorOpen, setEditorOpen]);

  if (!birthday) return null;
  const link = shareUrl(slug);
  const open = (p: Pop) => { setSub(null); setPop(p); };
  const go = (to: string, preview: boolean) => { setPreviewReveal(preview); setSub(null); router.push(to || "/"); };
  const steps = [
    { key: "media", icon: "upload", title: "Add photos & videos", note: "Upload, caption, hide or delete", done: media.length > 0, onClick: () => open("media") },
    { key: "wish", icon: "pen", title: "Leave a wish", note: "The first one sets the tone", done: wishCount > 0, onClick: () => open("wish") },
    { key: "details", icon: "sliders", title: "Page details", note: "Name, birthday, time zone, welcome line", done: flag(`ww:step-details:${birthday.id}`), onClick: () => open("details") },
    { key: "theme", icon: "palette", title: "Update theme", note: "Preview, search, Use this theme", done: flag(`ww:step-theme:${birthday.id}`), onClick: () => open("theme") },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  const active = sub ?? (pop === "invite" ? "invite" : pop ? "cust" : "live");
  const items: MenuItem[] = [
    { key: "home", label: "Home", icon: "home", href: `${siteOrigin()}/` },
    { key: "live", label: "Live", icon: "play", onSelect: () => setSub(sub === "live" ? null : "live") },
    { key: "cust", label: "Customize", icon: "sliders", onSelect: () => setSub(sub === "cust" ? null : "cust") },
    { key: "invite", label: "Invite", icon: "share", onSelect: () => open("invite") },
    { key: "more", label: "More", icon: "more", onSelect: () => setSub(sub === "more" ? null : "more") },
  ];

  return (
    <>
      {toast && <div className="nm-toast" role="status"><Icon name="check" size={16} stroke={2.6} />{toast}</div>}
      <NotchMenu className="nm-page" items={items} active={active} label="Page menu">
        {sub === "live" && (
          <SubMenu label="Live" index={1} onClose={() => setSub(null)}>
            {truePhase === "countdown" ? (
              <>
                <SubItem icon="clock" label="Countdown" current={!previewReveal && !onSlides} onClick={() => go(base, false)} />
                <SubItem icon="party" label="Celebrate" note="Preview" current={previewReveal && !onSlides} onClick={() => go(base, true)} />
                <SubItem icon="play" label="Slideshow" note="Preview" current={previewReveal && onSlides} onClick={() => go(`${base}/wishes`, true)} />
              </>
            ) : (
              <>
                <SubItem icon="party" label={truePhase === "memories" ? "Memories" : "Celebrate"} current={!onSlides} onClick={() => go(base, false)} />
                <SubItem icon="play" label="Slideshow" current={onSlides} onClick={() => go(`${base}/wishes`, false)} />
              </>
            )}
          </SubMenu>
        )}
        {sub === "cust" && (
          <SubMenu label="Customize" index={2} wide onClose={() => { setSub(null); setCreated(false); }}>
            <div className="nm-panel-head">
              <b>{created ? "Customize · next steps" : "Customize"}</b>
              <button type="button" onClick={() => { setSub(null); setCreated(false); }}>{created ? `${doneCount} of 4 · Hide` : "Close"}</button>
            </div>
            {steps.map((s) => (
              <button key={s.key} type="button" role="menuitem" className={`nm-step ${s.done ? "done" : ""}`} onClick={s.onClick}>
                <span className="nm-step-ico"><Icon name={s.done ? "check" : s.icon} size={17} stroke={2} /></span>
                <span className="nm-sub-txt"><b>{s.title}</b><small>{s.note}</small></span>
                <Icon name="chevron" size={14} stroke={2.4} className="nm-sub-chev" />
              </button>
            ))}
            <button type="button" role="menuitem" className="nm-step manage" onClick={() => open("wishes")}>
              <span className="nm-step-ico"><Icon name="eyeOff" size={17} stroke={2} /></span>
              <span className="nm-sub-txt"><b>Wishes</b><small>{wishCount ? `${wishCount} so far · hide or delete any wish` : "Hide or delete any wish"}</small></span>
              <Icon name="chevron" size={14} stroke={2.4} className="nm-sub-chev" />
            </button>
            {created && (
              <a role="menuitem" className="nm-allset add3-link" href={`${siteOrigin()}/calendar?add=1`}>
                <Icon name="calendar" size={16} />Optional: add 3 friends’ birthdays so Wish Well can remind you
              </a>
            )}
            <button type="button" role="menuitem" className="nm-allset" onClick={() => { setSub(null); setEditorOpen(true); }}>
              <Icon name="gear" size={16} />All settings: countdown, reveal preview, messages
            </button>
          </SubMenu>
        )}
        {sub === "more" && (
          <SubMenu label="More" index={4} onClose={() => setSub(null)}>
            <SubItem icon="link" label={copied ? "Copied" : "Copy link"} onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => { setCopied(false); setSub(null); }, 900); }} />
            <SubItem icon="expand" label="Fullscreen" note="F" onClick={() => { setSub(null); toggleFullscreen(); }} />
            <SubItem icon="gear" label="All settings" note="E" onClick={() => { setSub(null); setEditorOpen(true); }} />
            <SubItem icon="transfer" label="Transfer page" note="New" onClick={() => open("transfer")} />
            <SubItem icon="logout" label="Sign out" danger onClick={() => { setSub(null); supabase().auth.signOut(); }} />
          </SubMenu>
        )}
      </NotchMenu>
      {pop === "invite" && <ShareSheet name={birthday.firstName} url={link} slug={slug} phase={truePhase} onClose={() => setPop(null)} />}
      {pop === "details" && <DetailsSheet onClose={() => { setPop(null); bump((n) => n + 1); }} />}
      {pop === "theme" && <ThemeSheet onClose={() => { setPop(null); bump((n) => n + 1); }} />}
      {pop === "media" && <MediaSheet onClose={() => setPop(null)} />}
      {pop === "wishes" && <WishesSheet onClose={() => setPop(null)} />}
      {pop === "transfer" && <TransferSheet onClose={() => setPop(null)} />}
      {pop === "wish" && <WishComposer onClose={() => setPop(null)} />}
    </>
  );
}
