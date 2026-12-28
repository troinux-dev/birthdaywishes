"use client";

import { useEffect, useState } from "react";
import { autoFullscreenArmed, enterFullscreen } from "@/lib/fullscreen";

/**
 * On phone browsers that allow it (Android), the first touch turns on full screen: no address bar or
 * menus. It comes back on the next touch after a file picker, share sheet or the back gesture ends it,
 * unless the person turned it off themselves. Shows a small hint until it's on.
 */
export default function AutoFullscreen() {
  const [hint, setHint] = useState(false);
  useEffect(() => {
    const onTouch = () => { if (autoFullscreenArmed()) enterFullscreen(); };
    const sync = () => setHint(autoFullscreenArmed());
    sync();
    // touchend and click both count as a person's action, which browsers require for full screen.
    document.addEventListener("touchend", onTouch, { capture: true, passive: true });
    document.addEventListener("click", onTouch, { capture: true, passive: true });
    document.addEventListener("fullscreenchange", sync);
    const t = setTimeout(() => setHint(false), 6000);
    return () => {
      document.removeEventListener("touchend", onTouch, { capture: true });
      document.removeEventListener("click", onTouch, { capture: true });
      document.removeEventListener("fullscreenchange", sync);
      clearTimeout(t);
    };
  }, []);
  if (!hint) return null;
  return <div className="fs-hint" role="status" aria-live="polite"><span aria-hidden>⤢</span>Tap anywhere for full screen</div>;
}
