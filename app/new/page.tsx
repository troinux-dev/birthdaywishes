"use client";

import { Suspense } from "react";
import NewEventForm from "@/components/app/NewEventForm";
import AppShell from "@/components/app/AppShell";

export default function NewEventPage() {
  return (
    <AppShell tab="new" title={<h1>New <span>event</span></h1>}>
      <Suspense fallback={<p className="hint">Loading…</p>}>
        <NewEventForm />
      </Suspense>
    </AppShell>
  );
}
