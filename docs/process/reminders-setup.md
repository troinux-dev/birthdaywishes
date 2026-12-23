# Reminders: email and guests' notifications (setup)

The daily reminder job is `GET /api/cron/reminders` (`app/api/cron/reminders/route.ts`). Vercel Cron calls it **once a day at 07:00 UTC (09:00 in South Africa)** (`vercel.json`). The planning rules are in `lib/reminderJob.ts` and tested by `scripts/e2e/reminder_job_test.mts`.

```mermaid
flowchart LR
  C["Vercel Cron 07:00 UTC"] -->|"Bearer CRON_SECRET"| R["/api/cron/reminders"]
  R -->|service role| DB[(Supabase)]
  R --> P{"planEmails / planPushes"}
  P -->|"RESEND_API_KEY"| E["Email per person: saved birthdays, pages opening, new wishes"]
  P -->|"VAPID keys"| N["Guests: wishes open · Memories begin"]
  R -->|"reminder_log, sent_*_at"| DB
```

Each part turns on only when its keys exist, so a missing key never breaks the app. In-app Alerts and the phone-calendar file work without any of these.

## Server-only settings (Vercel → Environment Variables)

None of these may start with `NEXT_PUBLIC_` or `NEXT_`. They must never reach the browser.

| Name | What it is | Where to get it |
|---|---|---|
| `CRON_SECRET` | A long random string. Vercel sends it to the job; anyone without it gets 401. | Make one (e.g. a password manager's 40-character password) |
| `SUPABASE_SERVICE_ROLE_KEY` | Lets the job read every account's reminders. **Secret.** | Supabase → Project settings → API keys → `service_role` / secret key (use the **dev** project's key for wishwell-dev) |
| `RESEND_API_KEY` | Sends the emails | resend.com → API keys |
| `REMINDER_FROM` | The sender, e.g. `Wish Well <reminders@wishwellhq.co>` | A domain you've verified in Resend (until then, Resend only delivers to your own address) |
| `VAPID_PRIVATE_KEY` | Signs guests' browser notifications. **Secret.** | Generated together with the public key below |
| `VAPID_SUBJECT` | `mailto:` contact for push services, e.g. `mailto:hello@wishwellhq.co` | Your brand mailbox |

## Public setting

| Name | What it is |
|---|---|
| `NEXT_VAPID_PUBLIC_KEY` (or `NEXT_PUBLIC_VAPID_PUBLIC_KEY`) | The public half of the VAPID pair. Without it the “Remind me” button stays hidden. |

Generate a VAPID pair once per environment (dev and production each get their own):

```bash
npx web-push generate-vapid-keys
```

## Checking it

- Planned without sending: `curl -H "Authorization: Bearer $CRON_SECRET" https://wishwell-dev.vercel.app/api/cron/reminders?dry=1`
- Vercel → the project → **Cron Jobs** shows each run and its response (how many emails and notifications were sent).
- One email per person per day at most (`reminder_log`). If sending fails, the record is removed so the next run tries again.
- Guests' notifications are sent once each (`sent_open_at`, `sent_memories_at`). A browser that has unsubscribed (404/410) is removed.

## Notes

- **iPhone:** web notifications only work once Wish Well is added to the Home Screen (Share → Add to Home Screen). The Remind me card says so on iPhones.
- **Send time:** the job runs once a day (Vercel Hobby allows daily cron jobs), so the “Send at” choice in Account › Notifications is stored for later. Today everyone gets reminders at about 09:00 South African time.
- **New wishes “as they come”** is sent in the daily email for now, along with the daily summary.


## Notifications on owners' devices (v0.17.0-dev.10)

Same VAPID keys as guests' Remind me, nothing extra to set. Owners turn them on from the gentle card on Home (it comes back every 5 days until they do) or with **Account › Notifications › Notifications on this device**. The daily job sends at most one notification a day per person, to every device they turned on, with the same items as the reminder email. It works even if email is switched off. Dead devices (404/410 from the push service) are removed automatically.

On iPhone, notifications need Wish Well on the Home Screen first (Apple's rule); the switch explains this.
