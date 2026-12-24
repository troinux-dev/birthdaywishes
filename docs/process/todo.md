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

## Features

- [ ] **Onboarding ad (looping 9:16 video):** first cut done, in [docs/marketing/onboarding-ad](../marketing/onboarding-ad/README.md). Next: add sound, post on TikTok, Reels and WhatsApp Status, and swap the "Coming soon" transfer card for the real flow once transfer ships.

- [ ] **Transfer a page to the birthday person** (with all photos, videos and wishes). Proposed flow below; design board first, then build on `develop`.

### Page transfer: proposed flow

A two-sided handshake. Each person proves who they are on their own device, and nobody has to read a code out loud unless they choose the extra check.

1. **A (the page's author) starts it.** Page › More › **Transfer page**. A types B's email and confirms with a 6-digit code sent to A's own email. This step-up check proves it's really A, even on a phone left signed in.
2. **B gets a transfer link** by email (or A shares it, for example on WhatsApp). It works once and expires after 48 hours.
3. **B accepts while signed in with that same email** (sign-up takes a minute if B is new). B sees a preview: the name, the date, and how many photos, videos and wishes.
4. **The extra check (on by default):** A's screen shows a 6-digit code that B types to accept. Only someone A is actually in touch with can finish. A can switch this off for "just send the link".
5. **The handover is all at once:** one database function moves the page to B. Photos, videos and wishes are filed under the page, not the person, so nothing is copied and nothing can go missing. The link guests already have keeps working.
6. **Afterwards:**
   - Both get a confirmation email.
   - A can undo for 24 hours, unless B has already made changes.
   - A optionally stays on as **co-host** (can add photos, can't delete the page or transfer it again). B can remove A as co-host.

**Safety rules:**
- Only one transfer at a time per page; A can cancel while it's pending.
- 5 wrong codes cancel the transfer.
- Codes and links are stored as one-way hashes only.
- Pages that are hidden or reported can't be transferred.
- Admins see transfers in the audit list (one-way codes only, per the admin privacy rule).

**Database (when built):** table `page_transfers` (page, from, to-email hash, code hashes, expires, status), functions `start_transfer`, `accept_transfer`, `cancel_transfer`, `undo_transfer`; optional `page_cohosts`. ERD and UML to be updated.

**Questions to settle at design time:**
- Is co-host on or off by default?
- Should B's acceptance need A to be online? With the code shown on A's screen, A does have to be reachable.
- Should the extra check be required, rather than on by default?

## Decisions

- [ ] Invite nudge for owners (from the user journeys board): still undecided.

## Later

- [ ] TikTok ad campaign.
- [ ] v0.17.0 overview document: design boards → journeys → data model → process flows.
