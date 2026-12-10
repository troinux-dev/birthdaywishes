"use client";

import { BirthdayProvider, useBirthday } from "./BirthdayProvider";
import Controls from "./Controls";
import Editor from "./Editor";
import { Backdrop } from "./Decor";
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
    <ThemeProvider id={birthday?.theme}>
      <Inner status={status} error={error}>{children}</Inner>
    </ThemeProvider>
  );
}

function Inner({ status, error, children }: { status: string; error: string | null; children: React.ReactNode }) {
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
