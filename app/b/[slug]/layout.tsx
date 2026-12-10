"use client";

import { useParams } from "next/navigation";
import { BirthdayProvider, useBirthday } from "@/components/BirthdayProvider";
import Controls from "@/components/Controls";
import Editor from "@/components/Editor";
import { Backdrop } from "@/components/Decor";

export default function BirthdayLayout({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  return (
    <BirthdayProvider slug={decodeURIComponent(slug).toLowerCase()}>
      <Gate>{children}</Gate>
    </BirthdayProvider>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { status, error } = useBirthday();

  if (status === "not-found" || status === "error") {
    return (
      <main className="stage notice-page">
        <Backdrop />
        <div className="notice-card">
          <p className="kicker">{status === "not-found" ? "Hmm" : "Something went wrong"}</p>
          <h1>{status === "not-found" ? "We couldn’t find this birthday" : "Couldn’t load this page"}</h1>
          <p>{status === "not-found" ? "Check the link you were sent. It looks like 19861210thandeka." : error}</p>
        </div>
      </main>
    );
  }

  return (
    <>
      {children}
      <Controls />
      <Editor />
    </>
  );
}
