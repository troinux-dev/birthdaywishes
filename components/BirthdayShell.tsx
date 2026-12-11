"use client";

import { BirthdayProvider, useBirthday } from "./BirthdayProvider";
import Controls from "./Controls";
import Editor from "./Editor";
import { Backdrop } from "./Decor";
import LogoMark from "./LogoMark";
import { siteOrigin } from "@/lib/site";
import { ThemeProvider } from "./ThemeContext";

export default function BirthdayShell({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <BirthdayProvider slug={slug}>
      <Gate>{children}</Gate>
    </BirthdayProvider>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { status, error, birthday } = useBirthday();
  return (
    <ThemeProvider id={birthday?.theme} options={birthday?.themeOptions}>
      <Inner status={status} error={error}>{children}</Inner>
    </ThemeProvider>
  );
}

function Inner({ status, error, children }: { status: string; error: string | null; children: React.ReactNode }) {
  if (status === "hidden") {
    return (
      <main className="stage notice-page">
        <Backdrop />
        <div className="notice-card">
          <p className="kicker">Wish Well</p>
          <h1>This page isn’t available right now</h1>
          <p>It’s being reviewed. Please check back later.</p>
        </div>
      </main>
    );
  }
  if (status === "not-found" || status === "error") {
    return (
      <main className="stage notice-page">
        <Backdrop />
        <div className="notice-card">
          <p className="kicker">{status === "not-found" ? "Hmm" : "Something went wrong"}</p>
          <h1>{status === "not-found" ? "We couldn’t find this birthday" : "Couldn’t load this page"}</h1>
          <p>{status === "not-found" ? "The link may be mistyped or cut short. Check the link you were sent, or try it again." : error}</p>
          <div className="notice-actions">
            <button type="button" className="notice-retry" onClick={() => window.location.reload()}>Try the link again</button>
            <a className="notice-start" href={`${siteOrigin()}/?start=1`}>
              <span className="start-own-logo" aria-hidden><LogoMark size={26} /></span>Start your own Wish Well
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      {children}
      <PreviewBanner />
      <HiddenStrip />
      <Controls />
      <Editor />
    </>
  );
}

/** Admins previewing the reveal see a banner, so they never mistake it for what guests see. */
function PreviewBanner() {
  const { previewReveal, setPreviewReveal, truePhase } = useBirthday();
  if (!previewReveal || truePhase !== "countdown") return null;
  return (
    <div className="preview-banner" role="status">
      <span>Preview of the reveal · guests still see the countdown</span>
      <button type="button" onClick={() => setPreviewReveal(false)}>Back to countdown</button>
    </div>
  );
}

/** The owner (or an admin acting on a report) opening a hidden page sees why visitors can't. */
function HiddenStrip() {
  const { birthday } = useBirthday();
  if (birthday?.moderation !== "hidden") return null;
  return (
    <div className="preview-banner hidden-strip" role="status">
      <span>Hidden from visitors while it’s reviewed{birthday.moderationNote ? ` · Admin note: “${birthday.moderationNote}”` : ""}</span>
      <a href="/">Dashboard</a>
    </div>
  );
}
