import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { emailHtml, planDevicePushes, planEmails, planPushes, type JobDevice, type JobGuest, type JobPage, type JobPagePrefs, type JobPrefs, type JobSaved, type JobUser } from "@/lib/reminderJob";
import { SITE_URL } from "@/lib/site";
import { SUPABASE_URL } from "@/lib/supabase";

/**
 * Daily reminder job (v0.17.0). Vercel Cron calls it once a day (vercel.json), with
 * "Authorization: Bearer $CRON_SECRET". It sends:
 *  - one email per person with what's due today (saved birthdays, own pages opening, new wishes), and
 *  - one notification per person per day on each device they turned on (same items as the email), and
 *  - guests' two browser notifications (wishes open; Memories begin).
 * Each part switches on only when its server-only settings exist, so a missing key never breaks anything:
 *   SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)  read every account's reminders (server only)
 *   RESEND_API_KEY + REMINDER_FROM                       send emails
 *   VAPID public key + VAPID_PRIVATE_KEY (+ VAPID_SUBJECT) send browser notifications
 * ?dry=1 plans without sending or recording anything.
 */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const env = (...names: string[]) => names.map((n) => process.env[n]?.trim()).find((v) => v) ?? "";

export async function GET(req: NextRequest) {
  const secret = env("CRON_SECRET");
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const dry = req.nextUrl.searchParams.get("dry") === "1";
  const url = SUPABASE_URL; // inlined at build time, so it matches the app (dev or production)
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");
  if (!url || !serviceKey) return NextResponse.json({ error: "not configured: SUPABASE_SERVICE_ROLE_KEY" }, { status: 503 });
  const origin = SITE_URL || req.nextUrl.origin;
  const sb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const now = new Date();

  // Everything the plan needs, read with the service role (server only).
  const users: JobUser[] = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    users.push(...data.users.map((u) => ({ id: u.id, email: u.email ?? null, name: String(u.user_metadata?.full_name ?? "") })));
    if (data.users.length < 1000) break;
  }
  const since = new Date(now.getTime() - 86400_000).toISOString();
  const [prefs, saved, pages, pagePrefs, wishes, guests, devices] = await Promise.all([
    sb.from("notification_prefs").select("user_id,remind_days,wishes,channels,timezone"),
    sb.from("saved_birthdays").select("id,owner_id,first_name,last_name,birth_month,birth_day,relation,remind_days"),
    sb.from("birthdays").select("id,owner_id,slug,first_name,celebrate_on,timezone,moderation"),
    sb.from("page_alert_prefs").select("birthday_id,remind_days,wishes"),
    sb.from("wishes").select("birthday_id").gte("created_at", since).eq("hidden", false),
    sb.from("guest_reminders").select("id,birthday_id,endpoint,p256dh,auth,sent_open_at,sent_memories_at"),
    sb.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth"),
  ]);
  const failed = [prefs, saved, pages, pagePrefs, wishes, guests, devices].find((r) => r.error);
  if (failed?.error) return NextResponse.json({ error: failed.error.message }, { status: 500 });
  const newWishes: Record<string, number> = {};
  for (const w of wishes.data ?? []) newWishes[w.birthday_id] = (newWishes[w.birthday_id] ?? 0) + 1;

  const planInput = { now, origin, users, prefs: (prefs.data ?? []) as JobPrefs[], saved: (saved.data ?? []) as JobSaved[],
    pages: (pages.data ?? []) as JobPage[], pagePrefs: (pagePrefs.data ?? []) as JobPagePrefs[], newWishes };
  const emails = planEmails(planInput);
  const ownerPushes = planDevicePushes({ ...planInput, devices: (devices.data ?? []) as JobDevice[] });
  const pushes = planPushes({ now, origin, guests: (guests.data ?? []) as JobGuest[], pages: (pages.data ?? []) as JobPage[] });
  const report = { dry, emails: { planned: emails.length, sent: 0, skipped: 0, failed: 0, enabled: false }, pushes: { planned: pushes.length, sent: 0, gone: 0, failed: 0, enabled: false },
    devices: { planned: ownerPushes.length, sent: 0, skipped: 0, gone: 0, failed: 0, enabled: false } };
  if (dry) return NextResponse.json({ ...report, sample: emails.slice(0, 3).map((e) => ({ date: e.date, items: e.items.map((i) => i.title) })), deviceSample: ownerPushes.slice(0, 3).map((p) => ({ title: p.title, devices: p.devices.length })) });

  // Emails: once per person per (their) day, recorded first so a re-run never sends twice.
  const resendKey = env("RESEND_API_KEY"), from = env("REMINDER_FROM");
  report.emails.enabled = !!(resendKey && from);
  if (report.emails.enabled) {
    for (const plan of emails) {
      const { error: logErr } = await sb.from("reminder_log").insert({ kind: "email", ref: plan.user.id, sent_on: plan.date });
      if (logErr) { report.emails.skipped++; continue; } // already sent today
      const { subject, html, text } = emailHtml(plan, origin);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST", headers: { authorization: `Bearer ${resendKey}`, "content-type": "application/json" },
        body: JSON.stringify({ from, to: plan.user.email, subject, html, text }),
      }).catch(() => null);
      if (res?.ok) report.emails.sent++;
      else { report.emails.failed++; await sb.from("reminder_log").delete().match({ kind: "email", ref: plan.user.id, sent_on: plan.date }); }
    }
  }

  // Guests' browser notifications.
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "", vapidPrivate = env("VAPID_PRIVATE_KEY");
  report.pushes.enabled = !!(vapidPublic && vapidPrivate);
  if (report.pushes.enabled) {
    webpush.setVapidDetails(env("VAPID_SUBJECT") || "mailto:hello@wishwellhq.co", vapidPublic, vapidPrivate);
    // Owners' devices: once per person per day, recorded first; if no device takes it, cleared for a retry.
    report.devices.enabled = true;
    for (const plan of ownerPushes) {
      const { error: logErr } = await sb.from("reminder_log").insert({ kind: "push", ref: plan.user.id, sent_on: plan.date });
      if (logErr) { report.devices.skipped++; continue; }
      let delivered = 0;
      for (const d of plan.devices) {
        try {
          await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
            JSON.stringify({ title: plan.title, body: plan.body, url: plan.url }), { TTL: 12 * 3600 });
          delivered++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) { report.devices.gone++; await sb.from("push_subscriptions").delete().eq("id", d.id); }
          else report.devices.failed++;
        }
      }
      if (delivered) report.devices.sent++;
      else await sb.from("reminder_log").delete().match({ kind: "push", ref: plan.user.id, sent_on: plan.date });
    }
    for (const p of pushes) {
      try {
        await webpush.sendNotification({ endpoint: p.guest.endpoint, keys: { p256dh: p.guest.p256dh, auth: p.guest.auth } },
          JSON.stringify({ title: p.title, body: p.body, url: p.url }), { TTL: 6 * 3600 });
        report.pushes.sent++;
        await sb.from("guest_reminders").update(p.kind === "open" ? { sent_open_at: now.toISOString() } : { sent_memories_at: now.toISOString(), sent_open_at: p.guest.sent_open_at ?? now.toISOString() }).eq("id", p.guest.id);
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { report.pushes.gone++; await sb.from("guest_reminders").delete().eq("id", p.guest.id); }
        else report.pushes.failed++;
      }
    }
  }
  return NextResponse.json(report);
}
