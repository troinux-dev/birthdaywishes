"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { DeviceNotifySwitch } from "./NotifyPrompt";
import Sheet from "@/components/owner/Sheet";
import { Chips, DAY_OPTIONS } from "./Chips";
import { Icon } from "./icons";
import { usePrefs } from "./saved";
import { supabase } from "@/lib/supabase";
import { browserTimeZone } from "@/lib/time";
import { scheduleLabel, type Channel, type Prefs, type WishAlerts } from "@/lib/reminders";

type RowProps = { icon: string; title: string; note?: string; onClick?: () => void; tag?: string };

/** Account › Notifications: a row that opens the pop-up with the account default for reminders (board 22). */
export function AccountNotificationsRow({ Row }: { Row: React.ComponentType<RowProps> }) {
  const { prefs } = usePrefs();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("notifications")) setOpen(true); }, []);
  const wish = { instant: "wishes as they come", daily: "daily summary", off: "no wish alerts" }[prefs.wishes];
  const ch = prefs.channels.map((c) => ({ app: "app", email: "email", calendar: "calendar" }[c])).join(" + ");
  return (
    <>
      <Row icon="bell" title="Notifications" note={`${scheduleLabel(prefs.remind_days)} · ${wish} · ${ch || "nowhere"}`} tag="Pop-up" onClick={() => setOpen(true)} />
      {open && <NotifySheet initial={prefs} onClose={() => setOpen(false)} />}
    </>
  );
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);

function NotifySheet({ initial, onClose }: { initial: Prefs; onClose: () => void }) {
  const { session } = useAuth();
  const [days, setDays] = useState<number[]>(initial.remind_days);
  const [wishes, setWishes] = useState<WishAlerts>(initial.wishes);
  const [channels, setChannels] = useState<Channel[]>(initial.channels);
  const [hour, setHour] = useState(initial.send_hour);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const tz = browserTimeZone();
  const save = async () => {
    setBusy(true); setErr(null);
    const { error } = await supabase().from("notification_prefs").upsert({
      user_id: session!.user.id, remind_days: [...days].sort((a, b) => b - a), wishes, channels, send_hour: hour, timezone: tz, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    window.dispatchEvent(new Event("ww:prefs"));
    onClose();
  };
  return (
    <Sheet title="Notifications" sub="When and how Wish Well reminds you." onClose={onClose}
      foot={<button type="button" className="ps-go" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>}>
      <DeviceNotifySwitch />
      <div className="fld"><span>Before a birthday <small className="fld-help">· for your pages and saved birthdays</small></span>
        <Chips label="Reminder days" options={DAY_OPTIONS} value={days} onChange={setDays} /></div>
      <div className="fld"><span>New wishes on my pages <small className="fld-help">· while a page is counting down or celebrating</small></span>
        <Chips label="New wishes" single options={[{ v: "instant", label: "As they come" }, { v: "daily", label: "Daily summary" }, { v: "off", label: "Off" }]}
          value={[wishes]} onChange={(v) => setWishes(v[0] as WishAlerts)} /></div>
      <div className="fld"><span>Send to <small className="fld-help">· pick one or more</small></span>
        <Chips label="Send to" options={[{ v: "app", label: "In Wish Well" }, { v: "email", label: "Email" }, { v: "calendar", label: "Phone calendar" }]}
          value={channels} onChange={(v) => setChannels(v as Channel[])} /></div>
      <label className="fld"><span className="fld-split">Send at <small>Your time · {tz.replaceAll("_", " ")}</small></span>
        <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>{HOURS.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select>
      </label>
      {channels.includes("calendar") && <p className="ps-note"><Icon name="calendar" size={16} /><span>For your phone calendar, open Calendar and tap “Add all to my phone calendar”: each birthday repeats yearly with these reminders.</span></p>}
      <p className="ps-note"><Icon name="info" size={16} /><span>This is your account default. To change it for one page or saved birthday, go to <b>Alerts › Schedules</b>.</span></p>
      {err && <p className="errors">{err}</p>}
    </Sheet>
  );
}
