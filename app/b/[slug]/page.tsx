"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useBirthday } from "@/components/BirthdayProvider";
import { useBasePath } from "@/lib/links";
import { fireCannons } from "@/components/Confetti";
import { Backdrop, Balloons, Bunting } from "@/components/Decor";

export default function CelebratePage() {
  const { ready, settings, media, slug } = useBirthday();
  const base = useBasePath(slug);
  const fired = useRef(false);
  const balloonImages = useMemo(
    () => media.filter((m) => m.kind === "image" && m.inBalloons).map((m) => m.url),
    [media]
  );

  useEffect(() => {
    if (!ready || fired.current) return;
    fired.current = true;
    const t = setTimeout(fireCannons, 900);
    return () => clearTimeout(t);
  }, [ready]);

  const fullName = `${settings.firstName} ${settings.lastName}`.trim();
  const [before, after] = (settings.tagline || "").split("{age}");
  const hasAge = (settings.tagline || "").includes("{age}");

  return (
    <main className={`stage celebrate ${ready ? "is-ready" : ""}`}>
      <Backdrop />
      <div className="giant-age" aria-hidden>{settings.age || ""}</div>
      <Balloons images={balloonImages} />
      <Bunting />

      <section className="hero">
        <p className="eyebrow"><span>✦</span> Today we celebrate <span>✦</span></p>
        <h1 className="hb" aria-label="Happy Birthday">
          {["Happy", "Birthday"].map((word, w) => (
            <span key={w} className="word">
              {word.split("").map((ch, i) => (
                <span key={i} className="ch" style={{ animationDelay: `${0.25 + (w * 6 + i) * 0.05}s` }}>{ch}</span>
              ))}
              {w === 0 && " "}
            </span>
          ))}
        </h1>
        {fullName && (
          <h2 className="name">
            {settings.firstName} <em>{settings.lastName}</em>
          </h2>
        )}
        <p className="tagline">
          {hasAge ? (
            <>
              {before}
              <span className="age-seal"><b>{settings.age}</b></span>
              {after}
            </>
          ) : settings.tagline}
        </p>
        <Link href={`${base}/wishes`} className="cta">
          Start the slideshow
          <svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
        </Link>
      </section>

      <p className="pop-hint">tap a balloon to pop it</p>
    </main>
  );
}
