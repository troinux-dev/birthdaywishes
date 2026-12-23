/**
 * The daily reminder job's plan (v0.17.0), kept pure so it can be tested without a database or email.
 * The route in app/api/cron/reminders gathers the rows, calls planEmails / planPushes, then sends.
 */
export type JobUser = { id: string; email: string | null; name: string };
export type JobPrefs = { user_id: string; remind_days: number[]; wishes: "instant" | "daily" | "off"; channels: string[]; timezone: string };
export type JobSaved = { id: string; owner_id: string; first_name: string; last_name: string; birth_month: number; birth_day: number; relation: string; remind_days: number[] | null };
export type JobPage = { id: string; owner_id: string | null; slug: string; first_name: string; celebrate_on: string; timezone: string; moderation: string };
export type JobPagePrefs = { birthday_id: string; remind_days: number[] | null; wishes: "instant" | "daily" | "off" | null };
export type JobGuest = { id: string; birthday_id: string; endpoint: string; p256dh: string; auth: string; sent_open_at: string | null; sent_memories_at: string | null };

export const DEFAULTS = { remind_days: [30, 10, 5], wishes: "daily" as const, channels: ["app", "email"], timezone: "UTC" };

/** yyyy-mm-dd for "now" in a time zone. */
export function localDate(now: Date, tz: string): string {
  try {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    return p; // en-CA gives yyyy-mm-dd
  } catch { return now.toISOString().slice(0, 10); }
}
const dayNum = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86400_000;
export const daysBetween = (fromIso: string, toIso: string) => Math.round(dayNum(toIso) - dayNum(fromIso));

/** Days from `today` (yyyy-mm-dd) to the next month/day (today counts as 0). 29 Feb → 28 Feb in other years. */
export function daysToBirthday(today: string, month: number, day: number): number {
  const y = Number(today.slice(0, 4));
  const at = (yy: number) => {
    const last = new Date(Date.UTC(yy, month, 0)).getUTCDate();
    return `${yy}-${String(month).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
  };
  let d = daysBetween(today, at(y));
  if (d < 0) d = daysBetween(today, at(y + 1));
  return d;
}

/** Midnight at the start of `date` in `tz`, as epoch ms. */
export function zonedMidnightMs(date: string, tz: string): number {
  const guess = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
  const off = (at: number) => {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(at));
    const g = (t: string) => Number(parts.find((x) => x.type === t)!.value);
    return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - at;
  };
  return guess - off(guess - off(guess));
}

export type EmailItem = { kind: "saved" | "page-soon" | "wishes"; title: string; body: string; cta: string; href: string };
export type EmailPlan = { user: JobUser; date: string; items: EmailItem[] };

const when = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);

/**
 * One email per person per day (their own date), listing everything due today:
 * saved birthdays on a reminder day, own pages on a reminder day before they open,
 * and a summary of new wishes from the last 24 hours (unless switched off).
 */
type PlanInput = {
  now: Date; origin: string; users: JobUser[]; prefs: JobPrefs[]; saved: JobSaved[]; pages: JobPage[]; pagePrefs: JobPagePrefs[];
  newWishes: Record<string, number>; // birthday_id → wishes in the last 24 h
};

/** Everything due today for one person (their own date): saved birthdays, own pages opening, new wishes. */
function itemsFor(user: JobUser, input: PlanInput): { date: string; items: EmailItem[] } {
  const { now, origin } = input;
  const pr = input.prefs.find((p) => p.user_id === user.id) ?? { user_id: user.id, ...DEFAULTS };
  const pagePrefsBy = new Map(input.pagePrefs.map((p) => [p.birthday_id, p]));
  const today = localDate(now, pr.timezone || "UTC");
  const items: EmailItem[] = [];
  for (const s of input.saved.filter((x) => x.owner_id === user.id)) {
    const left = daysToBirthday(today, s.birth_month, s.birth_day);
    if (!(s.remind_days ?? pr.remind_days).includes(left)) continue;
    const q = new URLSearchParams({ first: s.first_name, last: s.last_name, date: `${String(s.birth_month).padStart(2, "0")}-${String(s.birth_day).padStart(2, "0")}` });
    items.push({ kind: "saved", title: left === 0 ? `It’s ${s.first_name}’s birthday today!` : `${s.first_name}’s birthday is ${when(left)}`,
      body: `${s.relation ? `${s.relation}. ` : ""}Make a Wish Well page and invite people to leave wishes.`, cta: "Create a page", href: `${origin}/new?${q}` });
  }
  for (const p of input.pages.filter((x) => x.owner_id === user.id && x.moderation !== "hidden")) {
    const pp = pagePrefsBy.get(p.id);
    const pageToday = localDate(now, p.timezone);
    const left = daysBetween(pageToday, p.celebrate_on);
    if (left > 0 && (pp?.remind_days ?? pr.remind_days).includes(left)) {
      items.push({ kind: "page-soon", title: `${p.first_name}’s page opens ${when(left)}`, body: "Invite more people now so their wishes are waiting on the day.", cta: "Invite", href: `${origin}/b/${p.slug}` });
    }
    const wishes = pp?.wishes ?? pr.wishes;
    const n = input.newWishes[p.id] ?? 0;
    if (wishes !== "off" && n > 0) {
      items.push({ kind: "wishes", title: `${n} new wish${n === 1 ? "" : "es"} for ${p.first_name}`, body: left > 0 ? "They’re sealed until the big day." : "Open the page to read them.", cta: "Open the page", href: `${origin}/b/${p.slug}` });
    }
  }
  return { date: today, items };
}

/**
 * One email per person per day (their own date), listing everything due today:
 * saved birthdays on a reminder day, own pages on a reminder day before they open,
 * and a summary of new wishes from the last 24 hours (unless switched off).
 */
export function planEmails(input: PlanInput): EmailPlan[] {
  const out: EmailPlan[] = [];
  for (const user of input.users) {
    if (!user.email) continue;
    const pr = input.prefs.find((p) => p.user_id === user.id) ?? { user_id: user.id, ...DEFAULTS };
    if (!pr.channels.includes("email")) continue;
    const { date, items } = itemsFor(user, input);
    if (items.length) out.push({ user, date, items });
  }
  return out;
}

export type JobDevice = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string };
export type DevicePlan = { user: JobUser; date: string; devices: JobDevice[]; title: string; body: string; url: string };

/**
 * Owners' device notifications (v0.17.0-dev.10): at most one a day per person, to every device they
 * turned on, with the same items as the email (no email needed). Tapping opens the first item.
 */
export function planDevicePushes(input: PlanInput & { devices: JobDevice[] }): DevicePlan[] {
  const out: DevicePlan[] = [];
  for (const user of input.users) {
    const devices = input.devices.filter((d) => d.user_id === user.id);
    if (!devices.length) continue;
    const { date, items } = itemsFor(user, input);
    if (!items.length) continue;
    const [first, ...rest] = items;
    const body = rest.length ? `${first.body.split(".")[0]}. Plus ${rest.length} more: ${rest.map((i) => i.title).join(" · ")}` : first.body;
    out.push({ user, date, devices, title: first.title, body: body.slice(0, 180), url: rest.length ? `${input.origin}/alerts` : first.href });
  }
  return out;
}

export type PushPlan = { guest: JobGuest; kind: "open" | "memories"; title: string; body: string; url: string };

/** Guests' two notifications: when wishes open (the reveal) and when Memories begin (48 h later). */
export function planPushes(input: { now: Date; origin: string; guests: JobGuest[]; pages: JobPage[] }): PushPlan[] {
  const pages = new Map(input.pages.map((p) => [p.id, p]));
  const out: PushPlan[] = [];
  const t = input.now.getTime();
  for (const g of input.guests) {
    const p = pages.get(g.birthday_id);
    if (!p || p.moderation === "hidden") continue;
    const reveal = zonedMidnightMs(p.celebrate_on, p.timezone);
    const url = `${input.origin}/b/${p.slug}`;
    if (t >= reveal + 48 * 3600_000) {
      if (!g.sent_memories_at) out.push({ guest: g, kind: "memories", title: `${p.first_name}’s memories are here 💛`, body: "See the wishes, photos and videos from the big day.", url });
    } else if (t >= reveal && !g.sent_open_at) {
      out.push({ guest: g, kind: "open", title: `It’s ${p.first_name}’s birthday! 🎉`, body: "The wishes are open. Come and see yours on the slideshow.", url });
    }
  }
  return out;
}

export function emailHtml(plan: EmailPlan, origin: string): { subject: string; html: string; text: string } {
  const first = plan.items[0];
  const subject = plan.items.length === 1 ? first.title : `${first.title} (+${plan.items.length - 1} more)`;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
  const rows = plan.items.map((i) => `
    <tr><td style="padding:16px 20px;border-top:1px solid #E6ECF7">
      <p style="margin:0 0 4px;font:700 16px Arial,sans-serif;color:#0F1E3D">${esc(i.title)}</p>
      <p style="margin:0 0 12px;font:14px/1.5 Arial,sans-serif;color:#56668A">${esc(i.body)}</p>
      <a href="${esc(i.href)}" style="display:inline-block;padding:10px 18px;border-radius:99px;background:#2563EB;color:#fff;font:700 14px Arial,sans-serif;text-decoration:none">${esc(i.cta)}</a>
    </td></tr>`).join("");
  const html = `<!doctype html><html><body style="margin:0;background:#F1F5FC;padding:24px 12px">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden" cellpadding="0" cellspacing="0">
    <tr><td style="padding:22px 20px;background:#0F2F6B;color:#fff;font:800 20px Arial,sans-serif">Wish Well <span style="color:#FFC94A">·</span> reminders</td></tr>
    ${rows}
    <tr><td style="padding:16px 20px;border-top:1px solid #E6ECF7;font:12px/1.5 Arial,sans-serif;color:#7A88A6">
      You get this because reminders are on in your Wish Well account. <a href="${esc(origin)}/account?notifications=1" style="color:#2563EB">Change or turn off reminders</a>.
    </td></tr>
  </table></body></html>`;
  const text = plan.items.map((i) => `${i.title}\n${i.body}\n${i.href}`).join("\n\n") + `\n\nChange or turn off reminders: ${origin}/account?notifications=1`;
  return { subject, html, text };
}
