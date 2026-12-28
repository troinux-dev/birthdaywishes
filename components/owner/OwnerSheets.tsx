"use client";

import { useMemo, useState } from "react";
import { useBirthday } from "../BirthdayProvider";
import ThemePicker from "../ThemePicker";
import MediaManager from "./MediaManager";
import Sheet from "./Sheet";
import { ItemMenu, ShowFilter, useUndo } from "./useUndo";
import { Icon } from "../app/icons";
import { MONTH_NAMES, birthIso } from "../app/NewEventForm";
import { MEDIA_BUCKET, supabase } from "@/lib/supabase";
import { ageOn } from "@/lib/types";
import { longDate, nextBirthdayIso, shortDate } from "@/lib/time";
import { shareUrl } from "@/lib/links";
import { siteOrigin } from "@/lib/site";

function zones(current: string): string[] {
  let all: string[] = [];
  try { all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? []; } catch { /* old browser */ }
  return all.includes(current) ? all : [current, ...all];
}

/** Page details: who and when, edit and save (board 21). */
export function DetailsSheet({ onClose }: { onClose: () => void }) {
  const { birthday, updateBirthday, truePhase, slug } = useBirthday();
  const b = birthday!;
  const [first, setFirst] = useState(b.firstName);
  const [last, setLast] = useState(b.lastName);
  const [day, setDay] = useState(String(Number(b.birthDate.slice(8, 10))));
  const [month, setMonth] = useState(String(Number(b.birthDate.slice(5, 7))));
  const [year, setYear] = useState(b.birthDate.slice(0, 4));
  const [tz, setTz] = useState(b.timezone);
  const [tagline, setTagline] = useState(b.tagline);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const tzs = useMemo(() => zones(b.timezone), [b.timezone]);
  const date = birthIso(day, month, year);
  const dayMonthChanged = !!date && date.slice(5) !== b.birthDate.slice(5);
  // During the countdown, a new birthday moves the countdown to that birthday.
  const newCelebrate = dayMonthChanged && truePhase === "countdown" ? nextBirthdayIso(date) : b.celebrateOn;
  const changed = !!first.trim() && !!date && (first.trim() !== b.firstName || last.trim() !== b.lastName || date !== b.birthDate || tz !== b.timezone || tagline !== b.tagline);
  const link = shareUrl(slug);

  const save = () => {
    if (!changed) return onClose();
    updateBirthday({ firstName: first.trim(), lastName: last.trim(), birthDate: date, timezone: tz, tagline, celebrateOn: newCelebrate });
    try { localStorage.setItem(`ww:step-details:${b.id}`, "1"); } catch { /* private mode */ }
    onClose();
  };
  const remove = async () => {
    if (!confirm(`Delete ${b.firstName}'s page with all its messages, photos and videos? This can't be undone.`)) return;
    setBusy(true);
    const sb = supabase();
    for (const sub of ["images", "videos"]) {
      const { data } = await sb.storage.from(MEDIA_BUCKET).list(`${b.id}/${sub}`, { limit: 1000 });
      if (data?.length) await sb.storage.from(MEDIA_BUCKET).remove(data.map((f) => `${b.id}/${sub}/${f.name}`));
    }
    const { error } = await sb.from("birthdays").delete().eq("id", b.id);
    setBusy(false);
    if (error) alert(error.message); else window.location.href = `${siteOrigin()}/`;
  };

  return (
    <Sheet title="Page details" sub="Who and when. Theme, wishes and photos stay as they are." onClose={onClose}
      foot={<>
        <button type="button" className="ps-go" disabled={!first.trim() || !date || busy} onClick={save}>Save changes</button>
        <button type="button" className="ps-danger" disabled={busy} onClick={remove}>Delete this page…</button>
      </>}>
      <div className="ne-row">
        <label className="fld">Name<input maxLength={60} value={first} onChange={(e) => setFirst(e.target.value)} /></label>
        <label className="fld">Surname · optional<input maxLength={60} value={last} onChange={(e) => setLast(e.target.value)} /></label>
      </div>
      <div className="ne-row ne-date">
        <label className="fld">Birthday
          <span className="ne-dm">
            <select value={day} onChange={(e) => setDay(e.target.value)} aria-label="Day">{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
            <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">{MONTH_NAMES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
          </span>
        </label>
        <label className="fld ne-year">Born<input inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} /></label>
      </div>
      {!date && <p className="errors">That date doesn’t exist or is in the future.</p>}
      {date && dayMonthChanged && (
        <p className="ps-note"><Icon name="clock" size={18} stroke={2} />
          <span>Changed from {shortDate(b.birthDate.replace(/^\d{4}/, String(new Date().getFullYear())))}.{" "}
            {truePhase === "countdown" ? <>The countdown now ends <b>{longDate(newCelebrate)}, 00:00</b>. Turning <b>{ageOn(date, newCelebrate)}</b>. </> : <>The celebration day stays {longDate(b.celebrateOn)}. </>}
            Wishes already left stay.</span>
        </p>
      )}
      <label className="fld">Time zone · when the countdown hits zero
        <select value={tz} onChange={(e) => setTz(e.target.value)}>{tzs.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}</select>
      </label>
      <label className="fld">
        <span className="fld-split">Welcome line · optional <small>{tagline.length} / 160</small></span>
        <input maxLength={160} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Leave a wish before the big day!" />
        <small className="fld-help">Write <code>{"{age}"}</code> where the age should appear.</small>
      </label>
      <div className="ps-link">
        <Icon name="link" size={16} stroke={2} />
        <span><b>{link.replace(/^https?:\/\//, "")}</b><small>Link stays the same, so invites already sent still work</small></span>
        <button type="button" className="ghost-sm" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1400); }}>{copied ? "Copied" : "Copy"}</button>
      </div>
    </Sheet>
  );
}

/** Update theme: preview, search, Use this theme (board 18). */
export function ThemeSheet({ onClose }: { onClose: () => void }) {
  const { birthday, updateTheme, updateBirthday, truePhase } = useBirthday();
  const b = birthday!;
  return (
    <Sheet title="Update theme" sub="Only the look changes. Name, date, wishes and photos stay." onClose={onClose} wide
      foot={<button type="button" className="ps-go" onClick={onClose}>Done</button>}>
      <ThemePicker
        mode="customize"
        value={b.theme}
        options={b.themeOptions}
        locked={truePhase === "memories"}
        autoOpen
        details={{ firstName: b.firstName, lastName: b.lastName, tagline: b.tagline, age: ageOn(b.birthDate, b.celebrateOn), dateLabel: longDate(b.celebrateOn) }}
        onApply={async (id, opts) => {
          const err = await updateTheme(id, opts);
          if (!err) try { localStorage.setItem(`ww:step-theme:${b.id}`, "1"); } catch { /* private mode */ }
          return err;
        }}
        onUseTagline={(tagline) => updateBirthday({ tagline })}
      />
    </Sheet>
  );
}

/** Photos & videos: upload + the list (board 19), with hide, show and delete (board 27). */
export function MediaSheet({ onClose }: { onClose: () => void }) {
  const { media, allMedia } = useBirthday();
  const hidden = allMedia.length - media.length;
  return (
    <Sheet title="Photos & videos" sub={`${media.length} on the page${hidden ? ` · ${hidden} hidden` : ""} · guests see them in the celebration and slideshow`} onClose={onClose}
      foot={<button type="button" className="ps-go" onClick={onClose}>Done</button>}>
      <div className="ps-media"><MediaManager /></div>
    </Sheet>
  );
}

/** Wishes: every wish on the page, sealed ones too, with hide, show and delete (board 27). */
export function WishesSheet({ onClose }: { onClose: () => void }) {
  const { wishes, setWishHidden, removeWish, truePhase } = useBirthday();
  const [filter, setFilter] = useState<"all" | "shown" | "hidden">("all");
  const { later, done, pending, toast } = useUndo();
  const live = wishes.filter((w) => !pending.has(w.id));
  const hiddenCount = live.filter((w) => w.hidden).length;
  const list = live.filter((w) => filter === "all" || (filter === "hidden" ? w.hidden : !w.hidden));
  const sealed = truePhase === "countdown";
  return (
    <Sheet title="Wishes" onClose={onClose}
      sub={`${live.length} ${live.length === 1 ? "wish" : "wishes"}${hiddenCount ? ` · ${hiddenCount} hidden` : ""}${sealed ? " · sealed for guests until the big day" : ""}`}
      foot={<button type="button" className="ps-go" onClick={onClose}>Done</button>}>
      {live.length === 0 ? <p className="sf-empty">No wishes yet. Share the link and they’ll appear here as they arrive.</p> : (
        <>
          <ShowFilter value={filter} onChange={setFilter} total={live.length} hidden={hiddenCount} />
          {filter === "hidden" && list.length === 0 && <p className="sf-empty">Nothing hidden. Hidden wishes stay here for you; guests never see them.</p>}
          <ul className="wm-list">
            {list.map((w) => (
              <li key={w.id} className={`w-${w.color} ${w.hidden ? "is-hidden" : ""}`}>
                <div className="wm-txt">
                  <b>{w.from || "Anonymous"}{w.hidden && <span className="hid-tag inline">Hidden</span>}</b>
                  <p>{w.text}</p>
                </div>
                <ItemMenu label={`the wish from ${w.from || "Anonymous"}`} hidden={w.hidden}
                  onHide={() => {
                    const to = !w.hidden;
                    void setWishHidden(w.id, to);
                    done(to ? "Wish hidden from the page" : "Wish back on the page", () => void setWishHidden(w.id, !to), to ? "eyeOff" : "eye");
                  }}
                  onDelete={() => later(w.id, "Wish deleted", () => removeWish(w.id))} />
              </li>
            ))}
          </ul>
        </>
      )}
      {toast}
    </Sheet>
  );
}
