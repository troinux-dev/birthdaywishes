# To do

Open actions that need a person (keys, consoles, decisions). Tick them off here when done.

## Keys and settings (Vercel)

Notifications and reminder emails stay switched off until these are set. Nothing breaks without them: the cards, switches and emails simply don't appear. Server-only names never start with `NEXT_` or `NEXT_PUBLIC_`.

| Done | What | Dev (wishwell-dev) | Production (birthdaywishes) |
|---|---|---|---|
| [ ] | **Notification keys (VAPID)**: one pair per environment. Run `npx web-push generate-vapid-keys` on your computer. | `NEXT_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | same three names, a **different** pair |
| [ ] | **Daily job secret**: a long random string (`openssl rand -hex 32`). | `CRON_SECRET` | `CRON_SECRET` (a different value) |
| [ ] | **Service role key**: from that environment's own Supabase project (Project Settings › API Keys). | `SUPABASE_SERVICE_ROLE_KEY` from `wishwell-dev` | `SUPABASE_SERVICE_ROLE_KEY` from the production project |
| [ ] | **Reminder emails** (optional): resend.com key and a verified sender. | `RESEND_API_KEY`, `REMINDER_FROM` | same |
| [ ] | After adding any of them: Deployments › latest › ⋯ › **Redeploy**. | | |

`VAPID_SUBJECT` is `mailto:` plus a brand mailbox, never a personal address. Details: [reminders-setup.md](reminders-setup.md).

## Housekeeping

- [ ] Delete the old `dev` branch on GitHub (replaced by `develop`): repository › Branches › `dev` › delete.
- [ ] Give someone admin on dev, if wanted (only on request).

## Decisions

- [ ] Invite nudge for owners (from the user journeys board): still undecided.

## Later

- [ ] TikTok ad campaign.
- [ ] v0.17.0 overview document: design boards → journeys → data model → process flows.
