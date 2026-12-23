"use client";

import type { PageRow } from "./data";

export type CalEntry = {
  kind: "page" | "saved";
  key: string;
  mmdd: string;
  title: string;
  sub: string;
  note?: string;
  page?: PageRow;
  action?: React.ReactNode;
};

/** Saved birthdays arrive with the Calendar & Alerts update. */
export function useCalendarSaved(): CalEntry[] { return []; }
export function CalendarAside() { return null; }
export function CalendarExtras() { return null; }
