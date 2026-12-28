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

- [x] **Transfer a page to the birthday person** (built in v0.19.0-dev.1, on `develop` for user testing). Magic link shown in the app only, bound to one email, one use, 24 hours, undo for 24 hours; the old owner can keep a view-only copy. User stories and requirements: [docs/features/page-transfer.md](../features/page-transfer.md).
  - [ ] Later: co-host option, email confirmations.

- [x] **App look and feel on phones** (#78, v0.20.0-dev.1, on `develop` for testing): full screen on the first touch, keeping the time and battery; bars tuck away on scroll; Wish Well blue. [docs/features/full-screen-app.md](../features/full-screen-app.md)

- [ ] **Wish Well on the Google Play Store (Android).** Plan:
  1. **Package the web app, don't rewrite it.** Wish Well already installs as an app from the browser. Wrap that in a *Trusted Web Activity* using Google's Bubblewrap tool (or PWABuilder). One codebase keeps updating the Play app with every release, with no separate Android code.
  2. **Get the web app ready:**
     - manifest with the app name, maskable icons (192 and 512 px) and the theme colour;
     - a service worker that works offline (it already exists for notifications; add an offline page);
     - a custom domain for the store listing (the `wishwellhq.vercel.app` address works, but a short domain looks better).
  3. **Prove the site and the app belong together:** publish `/.well-known/assetlinks.json` with the app's package name (for example `app.wishwell`) and its signing key's SHA-256. Without it, Android shows a browser bar at the top.
  4. **Developer account:** Google Play Console, US$25 one-time.
     - An *organization* account needs a D-U-N-S number (can take weeks), but skips the tester rule below.
     - A *personal* account created after November 2023 must first run a **closed test with at least 12 testers opted in for 14 days in a row** before it can publish publicly.
  5. **Store listing:** short and full description, phone screenshots (from the design boards), feature graphic 1024×500, the onboarding ad as the promo video, the privacy policy link (/privacy), the Data safety form (email, name, photos and videos you upload, push tokens), a content rating questionnaire, and a target audience (adults).
  6. **Release path:** internal test (us) → closed test (12+ friends and family for 14 days) → production. Then each Wish Well release on `main` is live in the app straight away; rebuild the Android package only when the icon, name or Android target level must change.
  7. **Sign-in check:** Google sign-in and email links must open inside the app. Test both on a real phone during the closed test.
  - Needs from you: the Play Console account (and whether personal or organization), 12+ testers, and the final app name.

## Decisions

- [ ] Invite nudge for owners (from the user journeys board): still undecided.

## Later

- [ ] TikTok ad campaign.
- [ ] v0.17.0 overview document: design boards → journeys → data model → process flows.
