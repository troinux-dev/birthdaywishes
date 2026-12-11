"use client";

import { Backdrop } from "./Decor";
import LogoMark from "./LogoMark";
import { siteOrigin } from "@/lib/site";

/**
 * "Couldn’t find this Wish Well page": used for unknown birthday links and every other unknown address.
 * Pass `error` to show "Couldn’t load this page" with the reason instead.
 */
export default function NotFoundNotice({ error = null }: { error?: string | null }) {
  return (
    <main className="stage notice-page">
      <Backdrop />
      <div className="notice-card">
        <p className="kicker">{error === null ? "Hmm" : "Something went wrong"}</p>
        <h1>{error === null ? "Couldn’t find this Wish Well page" : "Couldn’t load this page"}</h1>
        {error && <p>{error}</p>}
        <p className="notice-try">
          <button type="button" className="notice-retry" onClick={() => window.location.reload()}>Try the link again</button> or
        </p>
        <div className="notice-actions">
          <a className="notice-start" href={`${siteOrigin() || ""}/?start=1`}>
            <span className="start-own-logo" aria-hidden><LogoMark size={26} /></span>Start your own Wish Well
          </a>
        </div>
      </div>
    </main>
  );
}
