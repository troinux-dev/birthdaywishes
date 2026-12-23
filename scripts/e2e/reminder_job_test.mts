// node --experimental-strip-types scripts/e2e/reminder_job_test.mts
import { daysToBirthday, emailHtml, localDate, planEmails, planPushes, zonedMidnightMs } from "../../lib/reminderJob.ts";
let ok = 0, bad = 0;
const check = (name: string, cond: boolean, info: unknown = "") => { if (cond) { ok++; console.log("PASS", name); } else { bad++; console.log("FAIL", name, info); } };
const now = new Date("2026-12-23T07:00:00Z"); // 09:00 in Johannesburg
check("local date in a zone", localDate(now, "Africa/Johannesburg") === "2026-12-23" && localDate(new Date("2026-12-23T23:30:00Z"), "Africa/Johannesburg") === "2026-12-24");
check("days to a birthday later this year", daysToBirthday("2026-12-23", 12, 31) === 8);
check("days to a birthday next year", daysToBirthday("2026-12-23", 1, 2) === 10);
check("birthday today is 0", daysToBirthday("2026-12-23", 12, 23) === 0);
check("29 Feb in a non-leap year falls on 28 Feb", daysToBirthday("2027-02-27", 2, 29) === 1);
check("zoned midnight", new Date(zonedMidnightMs("2026-12-25", "Africa/Johannesburg")).toISOString() === "2026-12-24T22:00:00.000Z");
const users = [{ id: "u1", email: "a@x.co", name: "A" }, { id: "u2", email: "b@x.co", name: "B" }, { id: "u3", email: null, name: "C" }];
const prefs = [{ user_id: "u2", remind_days: [10], wishes: "off" as const, channels: ["app"], timezone: "Africa/Johannesburg" }];
const saved = [
  { id: "s1", owner_id: "u1", first_name: "Mom", last_name: "", birth_month: 1, birth_day: 2, relation: "Mom", remind_days: null },        // 10 days → default includes 10
  { id: "s2", owner_id: "u1", first_name: "Kabelo", last_name: "", birth_month: 12, birth_day: 27, relation: "", remind_days: null },     // 4 days → not a reminder day
  { id: "s3", owner_id: "u1", first_name: "Lindi", last_name: "", birth_month: 12, birth_day: 24, relation: "", remind_days: [1] },      // tomorrow, own schedule
  { id: "s4", owner_id: "u2", first_name: "Zee", last_name: "", birth_month: 1, birth_day: 2, relation: "", remind_days: null },         // u2 has email off
];
const pages = [
  { id: "p1", owner_id: "u1", slug: "20270102-amara-abc", first_name: "Amara", celebrate_on: "2027-01-02", timezone: "Africa/Johannesburg", moderation: "ok" },
  { id: "p2", owner_id: "u1", slug: "20261221-sam-abc", first_name: "Sam", celebrate_on: "2026-12-21", timezone: "Africa/Johannesburg", moderation: "ok" },
  { id: "p3", owner_id: "u1", slug: "20270102-hid-abc", first_name: "Hid", celebrate_on: "2027-01-02", timezone: "Africa/Johannesburg", moderation: "hidden" },
];
const plans = planEmails({ now, origin: "https://wishwell-dev.vercel.app", users, prefs, saved, pages, pagePrefs: [{ birthday_id: "p2", remind_days: null, wishes: "off" }], newWishes: { p1: 3, p2: 5 } });
check("one email per person with something due", plans.length === 1 && plans[0].user.id === "u1", plans.map((p) => p.user.id));
const titles = plans[0]?.items.map((i) => i.title) ?? [];
check("saved birthday on a reminder day", titles.includes("Mom’s birthday is in 10 days"), titles);
check("not on other days", !titles.some((t) => t.startsWith("Kabelo")), titles);
check("own schedule per birthday", titles.includes("Lindi’s birthday is tomorrow"), titles);
check("own page opening on a reminder day", titles.includes("Amara’s page opens in 10 days"), titles);
check("new wishes summary", titles.includes("3 new wishes for Amara"), titles);
check("per-page wishes off respected", !titles.some((t) => t.includes("Sam")), titles);
check("hidden pages skipped", !titles.some((t) => t.includes("Hid")), titles);
check("create link pre-fills New event", plans[0].items.find((i) => i.kind === "saved")!.href.includes("/new?first=Mom"), plans[0].items);
const mail = emailHtml(plans[0], "https://wishwell-dev.vercel.app");
check("email subject counts extra items", /\(\+\d+ more\)$/.test(mail.subject), mail.subject);
check("email has a way to turn reminders off", mail.html.includes("/account?notifications=1") && mail.text.includes("/account?notifications=1"));
check("email escapes names", emailHtml({ ...plans[0], items: [{ kind: "saved", title: "<b>x</b>", body: "", cta: "c", href: "https://a" }] }, "o").html.includes("&lt;b&gt;"));
const g = (id: string, bid: string, open: string | null = null, mem: string | null = null) => ({ id, birthday_id: bid, endpoint: "https://p/" + id, p256dh: "k", auth: "a", sent_open_at: open, sent_memories_at: mem });
const pp = [
  { id: "today", owner_id: "u1", slug: "t", first_name: "Tumi", celebrate_on: "2026-12-23", timezone: "Africa/Johannesburg", moderation: "ok" },
  { id: "old", owner_id: "u1", slug: "o", first_name: "Old", celebrate_on: "2026-12-20", timezone: "Africa/Johannesburg", moderation: "ok" },
  { id: "soon", owner_id: "u1", slug: "s", first_name: "Soon", celebrate_on: "2026-12-30", timezone: "Africa/Johannesburg", moderation: "ok" },
];
const pushes = planPushes({ now, origin: "https://o", guests: [g("1", "today"), g("2", "today", "2026-12-23"), g("3", "old", "x"), g("4", "old", "x", "y"), g("5", "soon")], pages: pp });
check("push when wishes open", pushes.some((p) => p.guest.id === "1" && p.kind === "open"));
check("no second open push", !pushes.some((p) => p.guest.id === "2"));
check("push when Memories begin", pushes.some((p) => p.guest.id === "3" && p.kind === "memories"));
check("never twice", !pushes.some((p) => p.guest.id === "4") && !pushes.some((p) => p.guest.id === "5"));
console.log(`${ok}/${ok + bad}`);
process.exit(bad ? 1 : 0);
