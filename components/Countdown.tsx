"use client";

import { useEffect, useMemo, useState } from "react";
import { useBirthday } from "./BirthdayProvider";
import { Backdrop, Balloons, Bunting } from "./Decor";
import WishComposer from "./WishComposer";
import { longDate, shortDate, splitDuration } from "@/lib/time";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Shown before the celebration day (AC2): name, a countdown that ticks on the server's clock,
 * the admin's photos in balloons, "Leave a wish" and how many wishes are sealed.
 * In the last 24 hours the tiles become a live hh:mm:ss clock.
 */
export default function CountdownView() {
  const { ready, settings, media, birthday, revealAt, serverNow, wishCount } = useBirthday();
  const [now, setNow] = useState(0);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    setNow(serverNow());
    const t = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(t);
  }, [serverNow]);

  const balloonImages = useMemo(
    () => media.filter((m) => m.kind === "image" && m.inBalloons).map((m) => m.url),
    [media]
  );

  if (!birthday) return null;
  const left = Math.max(0, revealAt - now);
  const { days, hours, minutes, seconds } = splitDuration(left);
  const lastDay = left < 86_400_000;
  const first = settings.firstName || "the birthday star";

  return (
    <main className={`stage countdown ${ready && now ? "is-ready" : ""}`}>
      <Backdrop />
      <Balloons images={balloonImages} count={12} />
      <Bunting />

      <section className="cd">
        <p className="eyebrow"><span>✦</span> {lastDay ? "Almost time" : "The countdown is on"} <span>✦</span></p>
        <h1 className="cd-name">
          {settings.firstName} {settings.lastName && <em>{settings.lastName}</em>}
        </h1>
        <p className="cd-when">
          {settings.age > 0 && <>turns <strong>{settings.age}</strong> on </>}
          {longDate(birthday.celebrateOn)}
        </p>

        {lastDay ? (
          <div className="cd-clock" role="timer" aria-label={`${hours} hours ${minutes} minutes ${seconds} seconds to go`}>
            <b>{pad(hours)}:{pad(minutes)}:{pad(seconds)}</b>
            <span><i>Hours</i><i>Min</i><i>Sec</i></span>
          </div>
        ) : (
          <div className="cd-tiles" role="timer" aria-label={`${days} days ${hours} hours ${minutes} minutes to go`}>
            <div className="cd-tile lead"><b>{days}</b><span>{days === 1 ? "Day" : "Days"}</span></div>
            <div className="cd-tile"><b>{pad(hours)}</b><span>{hours === 1 ? "Hour" : "Hours"}</span></div>
            <div className="cd-tile"><b>{pad(minutes)}</b><span>Min</span></div>
          </div>
        )}

        <button className="cta cd-cta" onClick={() => setComposing(true)}>
          <svg viewBox="0 0 24 24"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z" /></svg>
          {lastDay ? "Last chance: leave a wish" : `Leave a wish for ${first}`}
        </button>

        <p className="cd-sealed">
          <svg viewBox="0 0 24 24" aria-hidden><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
          {wishCount > 0
            ? <span><strong>{wishCount} {wishCount === 1 ? "wish" : "wishes"}</strong> sealed so far · they open on the big day</span>
            : <span>Be the first to leave a wish · it opens on the big day</span>}
        </p>
      </section>

      <p className="cd-foot">Share this page: everyone who opens it before {shortDate(birthday.celebrateOn)} can add a wish</p>
      {composing && <WishComposer onClose={() => setComposing(false)} />}
    </main>
  );
}
