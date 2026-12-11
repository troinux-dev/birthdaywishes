// Time-zone helpers. A birthday page's phases change at midnight in the time zone
// of the admin who created it (saved on the birthday), whoever is viewing.

export type Phase = "countdown" | "celebration" | "memories";
export const CELEBRATION_HOURS = 48;

/** The viewer's IANA time zone, e.g. "Africa/Johannesburg". */
export function browserTimeZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Johannesburg"; }
  catch { return "Africa/Johannesburg"; }
}

/** Milliseconds the time zone is ahead of UTC at a given instant. */
function tzOffsetMs(at: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - at.getTime();
}

/** The instant of midnight at the start of `date` (yyyy-mm-dd) in time zone `tz`. */
export function zonedMidnight(date: string, tz: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  let ts = guess - tzOffsetMs(new Date(guess), tz);
  const again = guess - tzOffsetMs(new Date(ts), tz); // daylight-saving edge
  if (again !== ts) ts = again;
  return ts;
}

export function phaseAt(now: number, revealAt: number): Phase {
  if (now < revealAt) return "countdown";
  if (now < revealAt + CELEBRATION_HOURS * 3600_000) return "celebration";
  return "memories";
}

/** "Thursday, 25 December" style label for a yyyy-mm-dd date (calendar date, no time zone shift). */
export function longDate(date: string, withYear = false): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function shortDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, d)));
}

/** yyyy-mm-dd of the day after `date`, two days after, etc. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function splitDuration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** The next birthday (today counts) as yyyy-mm-dd, in the browser's calendar. Matches the database default for celebrate_on. */
export function nextBirthdayIso(birthDate: string): string {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const md = birthDate.slice(4);
  const thisYear = `${now.getFullYear()}${md}`;
  return thisYear >= today ? thisYear : `${now.getFullYear() + 1}${md}`;
}
