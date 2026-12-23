"use client";

import { Suspense } from "react";
import NewEventForm from "@/components/app/NewEventForm";
import AppShell from "@/components/app/AppShell";
import { DraftScreen, useDraftResume } from "@/components/app/Draft";
import { useAuth } from "@/components/AuthProvider";

export default function NewEventPage() {
  const { session, authReady } = useAuth();
  const resuming = useDraftResume();
  // Signed out: the 1-hour draft (try it first). Signed in: the real thing.
  if (authReady && !session) return <DraftScreen />;
  return (
    <AppShell tab="new" title={<h1>New <span>event</span></h1>}>
      {resuming ? <p className="hint">Saving your draft as a real page…</p> : (
        <Suspense fallback={<p className="hint">Loading…</p>}>
          <NewEventForm />
        </Suspense>
      )}
    </AppShell>
  );
}
