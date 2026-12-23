"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { claimCard, deviceOff, deviceOn, deviceState, dueToAsk, markAsked, pushSupported, type DeviceState } from "@/lib/push";

const ASKED = "ww:notify-asked";

/**
 * Gentle "Never miss a birthday" card (board 26): until notifications are on for this device, it comes
 * back once every 5 days; never on the same visit as the Home Screen card; only where this browser can
 * show notifications. Permission is requested only when the person taps Turn on.
 */
export default function NotifyPrompt() {
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!pushSupported() || deviceState() !== "off" || !dueToAsk(ASKED)) return;
    const t = setTimeout(() => {
      if (deviceState() !== "off" || !claimCard()) return;
      markAsked(ASKED);
      setShow(true);
    }, 9000);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  const on = async () => {
    setBusy(true);
    const r = await deviceOn();
    setBusy(false);
    if (r === "on") { setMsg("You’re all set. We’ll nudge you before birthdays."); setTimeout(() => setShow(false), 2500); }
    else if (r === "denied") { setMsg("Notifications are blocked in this browser’s settings. You can still get reminders by email."); setTimeout(() => setShow(false), 4000); }
    else if (r === "error") setMsg("That didn’t work. You can try again later in Account › Notifications.");
    else setShow(false);
  };
  return (
    <div className="ntf" role="dialog" aria-label="Turn on notifications">
      <div className="ntf-top">
        <span className="ntf-ico"><Icon name="bell" size={22} /></span>
        <span className="ntf-txt">
          <b>Never miss a birthday</b>
          <small>{msg ?? `Get a gentle nudge on this ${/Mobi|Android|iPhone/.test(navigator.userAgent) ? "phone" : "computer"} before birthdays you’ve saved, when your pages open, and when new wishes arrive.`}</small>
        </span>
      </div>
      {!msg && (
        <div className="ntf-btns">
          <button type="button" className="ntf-no" onClick={() => setShow(false)}>Not now</button>
          <button type="button" className="ntf-go" disabled={busy} onClick={on}>{busy ? "Turning on…" : "Turn on"}</button>
        </div>
      )}
    </div>
  );
}

/** Account › Notifications: a switch for this device (board 26). */
export function DeviceNotifySwitch() {
  const [state, setState] = useState<DeviceState>("unsupported");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setState(deviceState());
    read(); window.addEventListener("ww:push", read);
    return () => window.removeEventListener("ww:push", read);
  }, []);
  if (state === "unsupported") return null;
  const note = state === "ios-install" ? "On iPhone, first add Wish Well to your Home Screen (Share → Add to Home Screen), then open it from there."
    : state === "denied" ? "Blocked in this browser’s settings. Allow notifications for this site there, then come back."
    : "Upcoming birthdays, pages opening, new wishes. At most one a day.";
  const toggle = async () => {
    setBusy(true); setErr(null);
    const r = state === "on" ? await deviceOff() : await deviceOn();
    setBusy(false);
    if (r === "error") setErr("That didn’t work. Please try again."); else setState(r);
  };
  return (
    <div className="ntf-row">
      <label className="ntf-sw">
        <span className="ntf-sw-txt"><b>Notifications on this device</b><small>{note}</small></span>
        <input type="checkbox" role="switch" checked={state === "on"} disabled={busy || state === "ios-install" || state === "denied"} onChange={toggle} aria-label="Notifications on this device" />
        <i aria-hidden />
      </label>
      {err && <p className="errors">{err}</p>}
    </div>
  );
}
