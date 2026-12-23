"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { SignInForm, useAuth } from "@/components/AuthProvider";
import AppShell from "./AppShell";
import NewEventForm from "./NewEventForm";
import { Icon } from "./icons";
import { savedChanged } from "./saved";
import { clearDraft, readDraft, type Draft } from "@/lib/draft";
import { browserTimeZone } from "@/lib/time";
import { supabase } from "@/lib/supabase";

/** Signed out, from "Start your own Wish Well": build the first event now, sign up to keep it. */
export function DraftScreen() {
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => { setDraft(readDraft()); }, []);
  const [step, setStep] = useState<"build" | "signup">("build");
  const mins = draft ? Math.max(1, Math.round((draft.expires - Date.now()) / 60000)) : 60;
  return (
    <AppShell tab={null} requireAuth={false} title={<h1>Start your own <span>Wish Well</span></h1>}>
      {step === "build" ? (
        <>
          <p className="draft-note"><Icon name="clock" size={16} /><span><b>Try it first, no account needed.</b> Your draft stays on this device for 1 hour. Photos, wishes and the link come once you sign up.</span></p>
          <Suspense fallback={<p className="hint">Loading…</p>}>
            <NewEventForm draft onDraft={(d) => { setDraft(d); setStep("signup"); }} />
          </Suspense>
        </>
      ) : (
        <div className="draft-signup">
          <p className="draft-note good"><Icon name="check" size={16} stroke={2.4} /><span><b>{draft?.first}’s page is ready to go.</b> Create your account to save it. The draft is kept here for {mins} more minute{mins === 1 ? "" : "s"}.</span></p>
          <div className="ab-card draft-card"><SignInForm heading initial="create" /></div>
          <button type="button" className="link-btn draft-back" onClick={() => setStep("build")}>← Back to my draft</button>
        </div>
      )}
    </AppShell>
  );
}

/**
 * Once signed in, a draft made in this browser (within the hour) becomes a real page:
 * created, saved to the Calendar, then you land on it with Customize open.
 */
export function useDraftResume(): boolean {
  const { session } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const ran = useRef(false);
  useEffect(() => {
    if (!session || ran.current) return;
    const d = readDraft();
    if (!d) return;
    ran.current = true;
    setBusy(true);
    (async () => {
      const sb = supabase();
      const { data, error } = await sb.from("birthdays")
        .insert({ first_name: d.first, last_name: d.last, birth_date: d.date, theme: d.theme, theme_options: d.themeOptions ?? {}, timezone: browserTimeZone() })
        .select().single();
      clearDraft();
      if (error) { setBusy(false); alert(`Couldn’t save your draft: ${error.message}`); return; }
      await sb.from("saved_birthdays").insert({ first_name: d.first, last_name: d.last, birth_month: Number(d.date.slice(5, 7)), birth_day: Number(d.date.slice(8, 10)), birth_year: Number(d.date.slice(0, 4)) });
      savedChanged();
      try { sessionStorage.setItem("ww:sent-new", "1"); } catch { /* private mode */ }
      router.replace(`/b/${data.slug}?created=1`);
    })();
  }, [session, router]);
  return busy;
}
