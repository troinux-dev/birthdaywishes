"use client";

export type AlertItem = {
  id: string;
  tone: "info" | "warn" | "good";
  icon: string;
  title: string;
  body: string;
  at: number;
  href?: string;
  cta?: string;
  notice?: string;
  action?: React.ReactNode;
};

/** Saved-birthday reminders and per-page schedules arrive with the Calendar & Alerts update. */
export function useSavedAlerts(): AlertItem[] { return []; }
export function AlertsExtras() { return null; }
