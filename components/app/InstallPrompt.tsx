"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";
import LogoMark from "@/components/LogoMark";
import { canPromptInstall, isInstalled, isIOS, onInstallChange, promptInstall } from "@/lib/install";
import { claimCard } from "@/lib/push";

const ASKED = "ww:install-asked";

/**
 * A gentle card a few seconds in: add Wish Well to the Home Screen or desktop.
 * Asked once, ever, on this device, and only if it isn't installed already (board 26).
 * Account keeps an "Add to Home Screen" row for later.
 */
export default function InstallPrompt() {
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  const [, bump] = useState(0);
  useEffect(() => onInstallChange(() => bump((n) => n + 1)), []);
  useEffect(() => {
    if (isInstalled()) return;
    try { if (localStorage.getItem(ASKED) || localStorage.getItem("ww:installed")) return; } catch { return; }
    const t = setTimeout(() => {
      const i = isIOS();
      if (isInstalled() || !(i || canPromptInstall()) || !claimCard()) return;
      try { localStorage.setItem(ASKED, String(Date.now())); } catch { /* ignore */ }
      setIos(i); setShow(true);
    }, 6000);
    return () => clearTimeout(t);
  }, []);
  if (!show || isInstalled()) return null;
  const snooze = () => setShow(false);
  return (
    <div className="inst" role="dialog" aria-label="Add Wish Well to your Home Screen">
      <span className="inst-logo"><LogoMark size={40} /></span>
      <span className="inst-txt">
        <b>Keep Wish Well one tap away</b>
        {ios
          ? <small>Tap <Icon name="share" size={13} stroke={2.2} /> <b>Share</b>, then <b>Add to Home Screen</b>. You’ll also be able to get reminders on your iPhone.</small>
          : <small>Add it to your {/Mobi|Android/.test(navigator.userAgent) ? "Home Screen" : "desktop"}: it opens like an app, no app store needed.</small>}
      </span>
      {!ios && <button type="button" className="inst-go" onClick={async () => { const okd = await promptInstall(); if (!okd) snooze(); else setShow(false); }}>Add</button>}
      <button type="button" className="inst-x" aria-label="Not now" onClick={snooze}><Icon name="x" size={16} /></button>
    </div>
  );
}

/** Account › Add to Home Screen: the same, on demand. */
export function InstallRow({ Row }: { Row: React.ComponentType<{ icon: string; title: string; note?: string; onClick?: () => void }> }) {
  const [, bump] = useState(0);
  const [help, setHelp] = useState(false);
  useEffect(() => onInstallChange(() => bump((n) => n + 1)), []);
  if (typeof window !== "undefined" && isInstalled()) return null;
  const ios = typeof window !== "undefined" && isIOS();
  return (
    <>
      <Row icon="download" title="Add to Home Screen" note={ios ? "Share → Add to Home Screen" : "Open Wish Well like an app, one tap away"}
        onClick={async () => { if (canPromptInstall()) await promptInstall(); else setHelp(true); }} />
      {help && <p className="hint inst-help">{ios ? "In Safari, tap Share, then Add to Home Screen." : "In Chrome or Edge, open the browser menu and choose Install Wish Well (or Add to Home screen on Android). Other browsers: add a bookmark to your desktop."}</p>}
    </>
  );
}
