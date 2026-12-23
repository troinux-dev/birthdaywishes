/**
 * Saved birthdays and reminder schedules (v0.17.0). Shared by Calendar, Alerts, Account › Notifications,
 * New event and the server reminder job, so "when is a reminder due" is worked out in one place.
 */
export const REMIND_CHOICES = [30, 10, 5, 1, 0] as const;
export const DEFAULT_DAYS = [30, 10, 5];
export type WishAlerts = "instant" | "daily" | "off";
export type Channel = "app" | "email" | "calendar";

export type Saved = {
  id: string;
  first_name: string;
  last_name: string;
  birth_month: number;
  birth_day: number;
  birth_year: number | null;
  relation: string;
  remind_days: number[] | null; // null = account default
};

export type Prefs = { remind_days: number[]; wishes: WishAlerts; channels: Channel[]; send_hour: number; timezone: string };
export const DEFAULT_PREFS: Prefs = { remind_days: DEFAULT_DAYS, wishes: "daily", channels: ["app", "email"], send_hour: 9, timezone: "UTC" };

export const fullName = (s: Pick<Saved, "first_name" | "last_name">) => `${s.first_name}${s.last_name ? ` ${s.last_name}` : ""}`;
const pad = (n: number) => String(n).padStart(2, "0");
export const mmdd = (s: Pick<Saved, "birth_month" | "birth_day">) => `${pad(s.birth_month)}-${pad(s.birth_day)}`;

/** The next time this birthday comes round (today counts), as a local date at midnight. 29 Feb → 28 Feb in other years. */
export function nextDate(month: number, day: number, from = new Date()): Date {
  const t0 = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const make = (y: number) => {
    const last = new Date(y, month, 0).getDate();
    return new Date(y, month - 1, Math.min(day, last));
  };
  const d = make(t0.getFullYear());
  return d < t0 ? make(t0.getFullYear() + 1) : d;
}
export const daysUntilDate = (d: Date, from = new Date()) =>
  Math.round((d.getTime() - new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()) / 86400_000);
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Which reminder is showing now: the smallest scheduled lead time that has been reached
 * (e.g. 14 days left with 30/10/5 → the 30-day one). null when nothing is due yet.
 */
export function dueStep(daysLeft: number, schedule: number[]): number | null {
  const reached = schedule.filter((d) => daysLeft <= d).sort((a, b) => a - b);
  return reached.length ? reached[0] : null;
}
/** Is today exactly one of the scheduled days? (what the email job sends on) */
export const sendsToday = (daysLeft: number, schedule: number[]) => schedule.includes(daysLeft);

export function scheduleLabel(days: number[] | null | undefined, fallback = "Account default"): string {
  if (!days) return fallback;
  if (!days.length) return "Off";
  return [...days].sort((a, b) => b - a).map((d) => (d === 0 ? "on the day" : `${d}`)).join(" · ").replace(/ · on the day$/, " · on the day") + (days.some((d) => d > 0) ? " days" : "");
}

export function whenText(daysLeft: number): string {
  return daysLeft === 0 ? "today" : daysLeft === 1 ? "tomorrow" : `in ${daysLeft} days`;
}

/** An .ics file: each saved birthday repeats yearly, with an alarm on each reminder day. */
export function icsFor(list: Saved[], defaults: number[], origin: string): string {
  const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wish Well//Birthdays//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Wish Well birthdays"];
  for (const s of list) {
    const first = nextDate(s.birth_month, s.birth_day);
    const start = isoDate(first).replaceAll("-", "");
    const end = isoDate(new Date(first.getFullYear(), first.getMonth(), first.getDate() + 1)).replaceAll("-", "");
    lines.push("BEGIN:VEVENT", `UID:${s.id}@wishwell`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`,
      "RRULE:FREQ=YEARLY", `SUMMARY:${esc(`${fullName(s)}’s birthday 🎂`)}`,
      `DESCRIPTION:${esc(`Make ${s.first_name} a Wish Well page or leave a wish: ${origin}/new?first=${encodeURIComponent(s.first_name)}&last=${encodeURIComponent(s.last_name)}&date=${pad(s.birth_month)}-${pad(s.birth_day)}`)}`,
      "TRANSP:TRANSPARENT");
    for (const d of s.remind_days ?? defaults) {
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(`${s.first_name}’s birthday ${whenText(d)}`)}`, `TRIGGER:-P${d}DT0H`, "END:VALARM");
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(text: string, name = "wishwell-birthdays.ics") {
  const blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
