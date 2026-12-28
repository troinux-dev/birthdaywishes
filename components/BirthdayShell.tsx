"use client";

import GuestRemindCard from "./GuestRemindCard";
import { BirthdayProvider, useBirthday } from "./BirthdayProvider";
import Controls from "./Controls";
import OwnerMenu from "./owner/OwnerMenu";
import { useAuth, useCanManage } from "./AuthProvider";
import { useEffect, useState } from "react";
import { isConfigured, supabase } from "@/lib/supabase";
import Editor from "./Editor";
import { Backdrop } from "./Decor";
import NotFoundNotice from "./NotFoundNotice";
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
  if (status === "not-found" || status === "error") return <NotFoundNotice error={status === "error" ? error ?? "" : null} />;

  return (
    <>
      {children}
      <PreviewBanner />
      <HiddenStrip />
      <PageMenu />
      <Editor />
    </>
  );
}

/** Owners (and admins acting on a report) get the v0.17.0 menu; guests keep today's dock. */
function PageMenu() {
  const { birthday } = useBirthday();
  const canManage = useCanManage(birthday?.id);
  return canManage ? <OwnerMenu /> : <><ViewOnlyBar id={birthday?.id} /><Controls /><GuestRemindCard /></>;
}

/** You gave this page away and kept it to watch: say so, so nobody wonders where the menu went. */
function ViewOnlyBar({ id }: { id?: string }) {
  const { session } = useAuth();
  const [owner, setOwner] = useState<string | null>(null);
  useEffect(() => {
    if (!id || !session || !isConfigured) return;
    supabase().rpc("view_only_owner", { p_birthday_id: id }).then(({ data }) => setOwner(typeof data === "string" ? data : null));
  }, [id, session]);
  if (!owner) return null;
  return <div className="vo-bar" role="status"><span aria-hidden>👁</span>View only · owned by {owner}</div>;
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
