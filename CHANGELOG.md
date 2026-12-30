# Changelog

All notable changes to **Wish Well** (formerly Birthday Wishes) are recorded here, one version per merged pull request.

- **Versioning:** [Semantic Versioning](https://semver.org/) while the product is pre-1.0. A new feature PR bumps the minor version (`0.x.0`); a fix or housekeeping PR bumps the patch version (`0.x.y`).
- **Tags & releases:** generated automatically. When a PR that bumps `package.json` merges to `main`, the **Release** GitHub Action tags the merge commit (for example `v0.9.4`) and publishes a GitHub Release with that version's entry below as the notes.
- **Deploys:** `main` deploys automatically to production on Vercel: https://wishwellhq.vercel.app (the old birthdaywishes-tan.vercel.app address forwards there)
- **Database:** each version lists its Supabase change. These were applied to the live project before the code merged, and they're all in `supabase/schema.sql`.

## Summary

Latest first. Every merged PR adds a row here, and the **Changelog** check on each PR enforces it.

| Version | PR | Summary |
|---|---|---|
| [v0.20.5-dev.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.5-dev.3) | [#133](https://github.com/troinux-dev/birthdaywishes/pull/133) | **Docs**: ERD and UML for payments; older diagrams render again |
| [v0.20.5-dev.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.5-dev.2) | [#131](https://github.com/troinux-dev/birthdaywishes/pull/131) | **Payments**: Pro and Pro Plus with Paystack, regional prices, upgrade, admin pricing |
| [v0.20.5-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.5-dev.1) | [#123](https://github.com/troinux-dev/birthdaywishes/pull/123) | **Security**: headers, safe upload types, path and time zone checks |
| [v0.20.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.4) | [#128](https://github.com/troinux-dev/birthdaywishes/pull/128) | **Alerts tabs pinned; free security checks** (production) |
| [v0.20.4-dev.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.4-dev.4) | [#126](https://github.com/troinux-dev/birthdaywishes/pull/126) | **Alerts**: Alerts / Schedules tabs stay pinned |
| [v0.20.4-dev.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.4-dev.2) | [#121](https://github.com/troinux-dev/birthdaywishes/pull/121) | **Security**: Semgrep and OSV-Scanner, so checks work on a private repo |
| [v0.20.4-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.4-dev.1) | [#119](https://github.com/troinux-dev/birthdaywishes/pull/119) | **Docs**: changelog order, feature table rows 42–48 |
| [v0.20.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.3) | [#117](https://github.com/troinux-dev/birthdaywishes/pull/117) | **Live domain: wishwellhq.co** (production) |
| [v0.20.3-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.3-dev.1) | [#109](https://github.com/troinux-dev/birthdaywishes/pull/109) | **Live domain**: wishwellhq.co is the main address; old links forward |
| [v0.20.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.2) | [#113](https://github.com/troinux-dev/birthdaywishes/pull/113) | **Web: every screen centred** (production) |
| [v0.20.2-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.2-dev.1) | [#111](https://github.com/troinux-dev/birthdaywishes/pull/111) | **Web**: every screen centred |
| [v0.20.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.1) | [#108](https://github.com/troinux-dev/birthdaywishes/pull/108) | **Admin dashboard: explanations as tooltips** (production) |
| [v0.20.1-dev.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.1-dev.2) | [#107](https://github.com/troinux-dev/birthdaywishes/pull/107) | **Admin**: all explanations as tooltips |
| [v0.20.1-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.1-dev.1) | [#104](https://github.com/troinux-dev/birthdaywishes/pull/104) | **Daily active users**: explanation as a tooltip |
| [v0.20.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0) | [#100](https://github.com/troinux-dev/birthdaywishes/pull/100) | **App look on phones, pinned controls, folding calendar, daily active users** (production) |
| [v0.20.0-dev.10](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.10) | [#99](https://github.com/troinux-dev/birthdaywishes/pull/99) | **Calendar**: month folds to fit events, on scroll; Show/Hide month |
| [v0.20.0-dev.9](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.9) | [#97](https://github.com/troinux-dev/birthdaywishes/pull/97) | **Titles**: Event calendar, Account |
| [v0.20.0-dev.8](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.8) | [#95](https://github.com/troinux-dev/birthdaywishes/pull/95) | **Calendar**: slim bar shows with few birthdays |
| [v0.20.0-dev.7](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.7) | [#93](https://github.com/troinux-dev/birthdaywishes/pull/93) | **Calendar bar**: month name shows once when open |
| [v0.20.0-dev.6](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.6) | [#91](https://github.com/troinux-dev/birthdaywishes/pull/91) | **Account tab**: name pinned on scroll, Plan & billing folds |
| [v0.20.0-dev.5](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.5) | [#89](https://github.com/troinux-dev/birthdaywishes/pull/89) | **Daily active users**: admin chart, account users vs guests |
| [v0.20.0-dev.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.4) | [#88](https://github.com/troinux-dev/birthdaywishes/pull/88) | **Pinned while you scroll**: dates, month filters, calendar bar; Admin on Account |
| [v0.20.0-dev.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.3) | [#85](https://github.com/troinux-dev/birthdaywishes/pull/85) | **Header shrinks on scroll**: slim bar while scrolling, full at the top |
| [v0.20.0-dev.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.2) | [#82](https://github.com/troinux-dev/birthdaywishes/pull/82) | **Fixed app frame**: header and menu stay put; only the content scrolls |
| [v0.20.0-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.20.0-dev.1) | [#80](https://github.com/troinux-dev/birthdaywishes/pull/80) | **App look on phones**: full screen on first touch keeping time and battery, bars tuck away on scroll, Wish Well blue |
| [v0.19.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.19.0) | [#77](https://github.com/troinux-dev/birthdaywishes/pull/77) | **Release**: v0.19.0-dev.1 to dev.5: page transfer with a magic link, transfer alerts with OK and Undo, view-only copies, project board tracking, issue templates, feature table, ERD and UML |
| [v0.19.0-dev.5](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.19.0-dev.5) | [#76](https://github.com/troinux-dev/birthdaywishes/pull/76) | **Transfer alerts**: transfer notices move to Alerts with OK and Undo (Undo for the old owner only); ERD and UML updated |
| [v0.19.0-dev.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.19.0-dev.4) | [#74](https://github.com/troinux-dev/birthdaywishes/pull/74) | **Feature table**: docs/feature_table.md lists every feature with its issue, release and description |
| [v0.19.0-dev.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.19.0-dev.3) | [#72](https://github.com/troinux-dev/birthdaywishes/pull/72) | **Issue templates**: feature, bug and release, with user story and acceptance criteria |
| [v0.19.0-dev.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.19.0-dev.2) | [#70](https://github.com/troinux-dev/birthdaywishes/pull/70) | **Project board**: issues and PRs for every feature, fix and release, synced by a workflow |
| [v0.19.0-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.19.0-dev.1) | [#65](https://github.com/troinux-dev/birthdaywishes/pull/65) | **Page transfer**: one-use magic link shown in the app, bound to one email, view-only copy option, 24 h undo; Play Store plan in to-do |
| [v0.18.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0) | [#62](https://github.com/troinux-dev/birthdaywishes/pull/62) | **Release**: v0.18.0-dev.1 to dev.7: hide/show/delete photos, videos and wishes; guests vs wishes chart; one app font; theme pill; Memories by month across years; security scans on every release; onboarding ad and to-dos |
| [v0.18.0-dev.7](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0-dev.7) | [#64](https://github.com/troinux-dev/birthdaywishes/pull/64) | **Dev only**: Security workflow (guards, npm audit, gitleaks, CodeQL) on every PR/release to DEV and PRD; UAT stage in the release flow; Memories months across years |
| [v0.18.0-dev.6](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0-dev.6) | [#63](https://github.com/troinux-dev/birthdaywishes/pull/63) | **Dev only**: DM Sans for every app control on every theme; theme pill on Home cards; Memories filtered by month, A–Z |
| [v0.18.0-dev.5](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0-dev.5) | [#61](https://github.com/troinux-dev/birthdaywishes/pull/61) | **Dev only**: owners hide/show/delete photos, videos and wishes with Undo; new Wishes pop-up in Customize |
| [v0.18.0-dev.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0-dev.4) | [#60](https://github.com/troinux-dev/birthdaywishes/pull/60) | **Dev only**: looping 9:16 onboarding ad (docs/marketing) + to-do; views tooltip beside tall bars |
| [v0.18.0-dev.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0-dev.3) | [#59](https://github.com/troinux-dev/birthdaywishes/pull/59) | **Docs**: page transfer added to the to-do list with a proposed secure flow |
| [v0.18.0-dev.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0-dev.2) | [#58](https://github.com/troinux-dev/birthdaywishes/pull/58) | **Dev only**: views pop-up shows guests vs wishes per day as a grouped bar chart with legend, totals, busiest day and tooltips |
| [v0.18.0-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.18.0-dev.1) | [#56](https://github.com/troinux-dev/birthdaywishes/pull/56) | **Dev only**: views chart with total, busiest day, thin bars, labels on peak and today, tap/hover/keyboard tooltip; privacy note removed from the pop-up |
| [v0.17.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0) | [#55](https://github.com/troinux-dev/birthdaywishes/pull/55) | **Release**: v0.17.0-dev.1 to dev.11 for everyone: new look and floating menu, Calendar with saved birthdays, Alerts, guest views per page, try-before-sign-up, notifications (owners + guests), Add to Home Screen, no duplicate pages |
| [v0.17.0-dev.11](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.11) | [#54](https://github.com/troinux-dev/birthdaywishes/pull/54) | **Dev only**: Calendar and Alerts offer Create page only for upcoming birthdays without a live page; New event refuses duplicates |
| [v0.17.0-dev.10](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.10) | [#53](https://github.com/troinux-dev/birthdaywishes/pull/53) | **Dev only**: Home Screen asked once; notifications card every 5 days until on (owners + guests who wished); device notifications in the daily job; menu on every signed-in screen; live view counts |
| [v0.17.0-dev.9](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.9) | [#52](https://github.com/troinux-dev/birthdaywishes/pull/52) | **Dev only**: Home shows guests per page (unique per device, private browsing included) + views pop-up |
| [v0.17.0-dev.8](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.8) | [#51](https://github.com/troinux-dev/birthdaywishes/pull/51) | **Dev only**: 1-hour drafts before sign-up; daily email/push reminder job; guests' Remind me; mark alerts viewed; Add to Home Screen |
| [v0.17.0-dev.7](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.7) | [#50](https://github.com/troinux-dev/birthdaywishes/pull/50) | **Dev only**: primary sky blue (#38B6FF) with navy text on it; header sky gradient |
| [v0.17.0-dev.6](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.6) | [#49](https://github.com/troinux-dev/birthdaywishes/pull/49) | **Dev only**: primary blue, secondary gold, tertiary purple; white panels |
| [v0.17.0-dev.5](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.5) | [#48](https://github.com/troinux-dev/birthdaywishes/pull/48) | **Dev only**: saved birthdays + Calendar (Create page, phone calendar .ics); Alerts reminders + Schedules; Account › Notifications; ERD/UML docs |
| [v0.17.0-dev.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.4) | [#47](https://github.com/troinux-dev/birthdaywishes/pull/47) | **Dev only**: `develop` replaces `dev`; app reads NEXT_APP_ENV / NEXT_SITE_DOMAIN / NEXT_SUPABASE_* / NEXT_GOOGLE_CLIENT_ID |
| [v0.17.0-dev.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.3) | [#46](https://github.com/troinux-dev/birthdaywishes/pull/46) | **Dev only**: floating notch menu; Home (Events/Memories), New event, Calendar, Alerts, Account; owner page menu with pop-ups (guests unchanged) |
| [v0.17.0-dev.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.2) | [#45](https://github.com/troinux-dev/birthdaywishes/pull/45) | **Dev only**: separate dev copy, wishwell-dev.vercel.app + its own Supabase project; production database protected from non-main builds |
| [v0.17.0-dev.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.17.0-dev.1) | [#44](https://github.com/troinux-dev/birthdaywishes/pull/44) | **Dev only**: `dev` branch, checks and pre-releases on dev; dev preview keeps links on its own address |
| [v0.16.7](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.7) | [#43](https://github.com/troinux-dev/birthdaywishes/pull/43) | **Fix**: celebration-day “Happy Birthday” was broken on every theme (admin .ch class collision); incident documented |
| [v0.16.6](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.6) | [#42](https://github.com/troinux-dev/birthdaywishes/pull/42) | **Not-found everywhere**: every broken or mangled link shows “Couldn’t find this Wish Well page” (no default 404 or 500) |
| [v0.16.5](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.5) | [#41](https://github.com/troinux-dev/birthdaywishes/pull/41) | Not-found page: “Couldn’t find this Wish Well page. Try the link again or [Start your own Wish Well]” |
| [v0.16.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.4) | [#40](https://github.com/troinux-dev/birthdaywishes/pull/40) | Not-found page: Try the link again or Start your own Wish Well (no example link) |
| [v0.16.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.3) | [#39](https://github.com/troinux-dev/birthdaywishes/pull/39) | Start your own Wish Well hidden while any pop-up is open (phones) |
| [v0.16.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.2) | [#38](https://github.com/troinux-dev/birthdaywishes/pull/38) | **Story QR fix**: QR built to spec (quiet zone, whole-pixel modules, black, 640 px) so phone cameras read it |
| [v0.16.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.1) | [#37](https://github.com/troinux-dev/birthdaywishes/pull/37) | **Admin scroll fix**: lists no longer cut off; metric cards pinned at the top while tables scroll |
| [v0.16.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.16.0) | [#36](https://github.com/troinux-dev/birthdaywishes/pull/36) | **Admin Accounts tab**: every account with all its pages; Overview lists every page (codes only) |
| [v0.15.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.15.3) | [#35](https://github.com/troinux-dev/birthdaywishes/pull/35) | **Shorter invite**: fits a WhatsApp status (6 lines, under 700 characters) with a fit counter |
| [v0.15.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.15.2) | [#34](https://github.com/troinux-dev/birthdaywishes/pull/34) | **Instagram story QR code**: story picture carries a QR code of the page link instead of a link sticker |
| [v0.15.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.15.1) | [#33](https://github.com/troinux-dev/birthdaywishes/pull/33) | Start your own Wish Well: app logo on desktop, small text link on phones |
| [v0.15.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.15.0) | [#32](https://github.com/troinux-dev/birthdaywishes/pull/32) | **Invite friends**: share template with the page link; WhatsApp, Facebook, Instagram story picture; ✨ Start your own Wish Well button |
| [v0.14.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.14.0) | [#31](https://github.com/troinux-dev/birthdaywishes/pull/31) | **Admin dashboard**: report a page, moderation queue, privacy-safe analytics and a Finance tab (paid vs free); admins only see reported pages |
| [v0.13.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.13.1) | [#30](https://github.com/troinux-dev/birthdaywishes/pull/30) | **Fix**: new users could not create pages (slug permission error); link clash check now covers all pages |
| [v0.13.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.13.0) | [#29](https://github.com/troinux-dev/birthdaywishes/pull/29) | **New page links** 20261225-amara-k7q2z9: celebration date + name + unique code; old links still work |
| [v0.12.6](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.12.6) | [#28](https://github.com/troinux-dev/birthdaywishes/pull/28) | **Main address wishwellhq.vercel.app**: old address forwards; main address separate from birthday subdomains |
| [v0.12.5](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.12.5) | [#27](https://github.com/troinux-dev/birthdaywishes/pull/27) | **Main domain setting**: set NEXT_PUBLIC_ROOT_DOMAIN and old addresses forward to it; auth and share links follow |
| [v0.12.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.12.4) | [#26](https://github.com/troinux-dev/birthdaywishes/pull/26) | **Google popup sign-in**: Google's screen shows the site, not the Supabase address; falls back to redirect |
| [v0.12.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.12.3) | [#25](https://github.com/troinux-dev/birthdaywishes/pull/25) | **Logo launch**: the star spins, blasts off like a rocket and lands back in the well on page load |
| [v0.12.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.12.2) | [#24](https://github.com/troinux-dev/birthdaywishes/pull/24) | **Branded sign-in**: Wish Well look; email fields hidden behind “Continue with email” |
| [v0.12.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.12.1) | [#23](https://github.com/troinux-dev/birthdaywishes/pull/23) | Removed the personal contact email from Privacy and Terms |
| [v0.12.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.12.0) | [#22](https://github.com/troinux-dev/birthdaywishes/pull/22) | **Wish Well**: new name and logo (purple, gold, blue), share image, Privacy and Terms pages for Google brand verification |
| [v0.11.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.11.0) | [#21](https://github.com/troinux-dev/birthdaywishes/pull/21) | **Accounts**: anyone can sign up (verified email or Google) and manage only their own pages; admins see all with owners; host-independent Google switch |
| [v0.10.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.10.4) | [#20](https://github.com/troinux-dev/birthdaywishes/pull/20) | **Bunting set C**: Baby's First, Teddy Picnic, Fairy Garden, Unicorn, Ballet, Mermaid (**20 of 44 themes**) |
| [v0.10.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.10.3) | [#19](https://github.com/troinux-dev/birthdaywishes/pull/19) | **Bunting set B**: Whiskey Lounge, Braai, Sports Bar (team colours), Havana, Winelands, Golf (14 of 44 themes) |
| [v0.10.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.10.2) | [#18](https://github.com/troinux-dev/birthdaywishes/pull/18) | **Bunting set A**: Garden Tea, Boho Picnic, Spa, Luau, Golden Jubilee, Generations, Shweshwe (8 of 44 themes) |
| [v0.10.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.10.1) | [#17](https://github.com/troinux-dev/birthdaywishes/pull/17) | **Bunting pilot**: Rosé & Gold Glamour gets swaying flag bunting in its own colours; groundwork to roll out in batches |
| [v0.10.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.10.0) | [#16](https://github.com/troinux-dev/birthdaywishes/pull/16) | **Theme library live**: 44 themes in a dropdown with live preview, theme-matched balloons, details never change, live switching, locked in Memories |
| [v0.9.5](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.9.5) | [#15](https://github.com/troinux-dev/birthdaywishes/pull/15) | **Theme library design**: 44 themes in 9 groups, theme-matched balloons, picker with live preview (images of every theme) |
| [v0.9.4](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.9.4) | [#14](https://github.com/troinux-dev/birthdaywishes/pull/14) | Summary table at the top of this changelog; a **Changelog** check on every PR (version bump, entry and summary row) |
| [v0.9.3](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.9.3) | [#13](https://github.com/troinux-dev/birthdaywishes/pull/13) | Visuals required on every PR (template + **PR visuals** check); v0.9.0 design exports |
| [v0.9.2](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.9.2) | [#12](https://github.com/troinux-dev/birthdaywishes/pull/12) | v0.9.0 screenshots in the changelog; release notes stay in sync with this file |
| [v0.9.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.9.1) | [#11](https://github.com/troinux-dev/birthdaywishes/pull/11) | **Release** GitHub Action: automatic version tags and GitHub Releases on merge to `main` |
| [v0.9.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.9.0) | [#10](https://github.com/troinux-dev/birthdaywishes/pull/10) | **Countdown** before the birthday, sealed wishes, 48-hour celebration, then **Memories** |
| [v0.8.1](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.8.1) | [#9](https://github.com/troinux-dev/birthdaywishes/pull/9) | Versioning: this changelog, the PR template and the README screenshot |
| [v0.8.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.8.0) | [#8](https://github.com/troinux-dev/birthdaywishes/pull/8) | Reactions on photos and videos |
| [v0.7.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.7.0) | [#7](https://github.com/troinux-dev/birthdaywishes/pull/7) | Four reactions (❤️ 🥂 🥳 👏), one per visitor and changeable; mobile touch-target pass |
| [v0.6.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.6.0) | [#6](https://github.com/troinux-dev/birthdaywishes/pull/6) | Reactions on wishes |
| [v0.5.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.5.0) | [#5](https://github.com/troinux-dev/birthdaywishes/pull/5) | Guests leave wishes without logging in; admins can hide or delete them |
| [v0.4.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.4.0) | [#4](https://github.com/troinux-dev/birthdaywishes/pull/4) | Production-ready hosting: standalone build and bundled fonts |
| [v0.3.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.3.0) | [#3](https://github.com/troinux-dev/birthdaywishes/pull/3) | Themes: Midnight Gold, Sky Sprint, Sunset Pop |
| [v0.2.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.2.0) | [#2](https://github.com/troinux-dev/birthdaywishes/pull/2) | Share previews, smaller photo uploads, slideshow preloading, upcoming-first dashboard |
| [v0.1.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.1.0) | [#1](https://github.com/troinux-dev/birthdaywishes/pull/1) | MVP: a birthday page for every person, with a celebrate page and a slideshow |
| [v0.0.0](https://github.com/troinux-dev/birthdaywishes/releases/tag/v0.0.0) | — | Repository created |

---

## [0.20.5-dev.3] - 2026-12-30 · ERD and UML for payments · [PR #133](https://github.com/troinux-dev/birthdaywishes/pull/133)

Item: [#132](https://github.com/troinux-dev/birthdaywishes/issues/132). Docs only, no app or database change.

- **ERD:** the billing tables now list every column (checked against the dev database), plus `birthdays.legacy` and who last changed the billing settings.
- **UML:** payments added to the app-structure diagram (Plan & billing, the return page, Admin pricing, the billing API); new **billing code** class diagram (plans, Paystack adapter, server core, routes); new **paid plan status** state diagram (active, past due, not renewing, cancelled, expired, refunded).
- **Fixed:** four older sequence diagrams (alerts, guest views, prompts, transfer) didn't render because semicolons in their text broke Mermaid. All 12 diagrams on the page now render.

---

## [0.20.5-dev.2] - 2026-12-29 · Payments phase 1: Paystack plans · [PR #131](https://github.com/troinux-dev/birthdaywishes/pull/131)

Item: [#130](https://github.com/troinux-dev/birthdaywishes/issues/130) (decisions in [#124](https://github.com/troinux-dev/birthdaywishes/issues/124)). Design: board 35. Docs: `docs/features/payments.md`, ERD and payment sequence in `docs/architecture/data-model.md`.

- **Plans:** Free (3 new pages, 60 s videos), Pro (R47 a year: memories forever, 10 pages, premium themes) and Pro Plus (R97 a year: unlimited pages, 2-minute videos). Pages made before launch stay free forever and don't count.
- **Account › Plan & billing:** plans at your region's price (from your device's time zone), then pay by a card that renews every year or for one year (card, Capitec Pay or EFT) on Paystack's secure page. When you come back, your plan switches on as soon as Paystack confirms. You can change your card, stop renewing, get a refund within 7 days, and see your billing history.
- **Upgrade Pro → Pro Plus** for a percentage of the price gap (50% by default: R25), keeping the renewal date.
- **Admin › Finance › Pricing:** local (South Africa) and global (US, UK, Europe, rest of world) prices, the upgrade %, and rand exchange rates, checked and logged with history. Admins are warned when a foreign card pays the South African price.
- **Limits:** a 4th new page on Free (11th on Pro) shows a link to the plans; the database enforces it. Pro Plus videos can be up to 2 minutes.
- **Security:**
  - Paystack keys are server-only.
  - Webhooks are checked: Paystack's addresses, an HMAC SHA-512 signature, and each event stored once.
  - Amounts are always worked out on the server, and a payment must match them.
  - Billing tables have row-level security.
  - The security guard now covers the Paystack keys.
- **Database:** migration `v0_20_5_dev_2_payments_paystack` (dev first, with the owner's confirmation).

---

## [0.20.5-dev.1] - 2026-12-29 · Every input and upload protected · [PR #123](https://github.com/troinux-dev/birthdaywishes/pull/123)

Item: [#122](https://github.com/troinux-dev/birthdaywishes/issues/122). Audit and fixes, from the owner's request to protect every input against SQL injection and other attacks.

- **Audit:** no SQL is ever built from user input (Supabase's parameterised API and typed functions only); every table has row-level security; every text field has a length or format check; text shown on pages and in emails is escaped.
- **Browser security headers** on every page: other sites can't frame Wish Well (clickjacking), no MIME sniffing, HTTPS enforced (HSTS), strict referrer, camera/microphone/location off.
- **Uploads:** only real photo and video formats (JPEG, PNG, WebP, GIF, HEIC, AVIF, MP4, MOV, WebM), never SVG, enforced by storage as well as the app.
- **Database checks:** a photo or video's stored path must sit in its own page's folder; notification time zones must be real ones. All existing data already fits (119 files on production).
- **Database:** migration `v0_20_4_dev_3_input_hardening` applied on dev 29 Dec 2026; production at the next release.

---

## [0.20.4] - 2026-12-29 · Alerts tabs pinned; free security checks · [PR #128](https://github.com/troinux-dev/birthdaywishes/pull/128)

**Production release** of v0.20.4-dev.1, dev.2 and dev.4 (PRs #119, #121, #126), on the owner's go-ahead. Release item: [#127](https://github.com/troinux-dev/birthdaywishes/issues/127). Deployment record: [docs/releases/v0.20.4.md](docs/releases/v0.20.4.md).

- **Alerts tab:** the Alerts / Schedules tabs stay pinned under the header while you scroll.
- **Security checks that also work on a private repo:** Semgrep (code scanning) and OSV-Scanner (new dependencies and licences) on every change; a shell-injection pattern in the release workflow fixed.
- **Docs:** changelog summary in order; feature table rows 42–48.
- No database changes. Input hardening (#122) follows in a later release.

---

## [0.20.4-dev.4] - 2026-12-29 · Alerts tabs stay pinned · [PR #126](https://github.com/troinux-dev/birthdaywishes/pull/126)

From user testing. Item: [#125](https://github.com/troinux-dev/birthdaywishes/issues/125).

- On the Alerts tab, the **Alerts / Schedules** tabs now stay pinned under the header while you scroll, like the dates on Home, so you can switch without scrolling back up.

---

## [0.20.4-dev.2] - 2026-12-29 · Security checks for a private repo · [PR #121](https://github.com/troinux-dev/birthdaywishes/pull/121)

Item: [#120](https://github.com/troinux-dev/birthdaywishes/issues/120).

- **Code scanning (Semgrep):** free Semgrep Community Edition scans every PR and push with security rules for JavaScript, TypeScript, React, Next.js, OWASP Top 10 and secrets; any high-severity finding blocks the change.
- **New dependencies (OSV):** Google's free OSV-Scanner blocks a PR that adds a known-vulnerable package, or a new package under a licence we can't ship.
- **CodeQL and GitHub dependency review** now run only while the repo is public, so the checks stay green once it's private. gitleaks, npm audit and the app guards are unchanged.
- Workflow and script only; the app is unchanged.

---

## [0.20.4-dev.1] - 2026-12-29 · Docs: changelog order and feature table · [PR #119](https://github.com/troinux-dev/birthdaywishes/pull/119)

Item: [#118](https://github.com/troinux-dev/birthdaywishes/issues/118).

- **Changelog:** the Summary table is sorted newest first again; the v0.20.3 entry records the checks after release and the owner's confirmation that wishwellhq.co works.
- **Feature table:** rows for the admin tooltips (v0.20.1), centred screens on computers (v0.20.2) and the live domain (v0.20.3), plus the to-do items: email sign-up off (#83), payment plans (#101), more occasions (#114) and feedback (#115).
- Documentation only; the app is unchanged.

---

## [0.20.3] - 2026-12-29 · Live domain: wishwellhq.co · [PR #117](https://github.com/troinux-dev/birthdaywishes/pull/117)

**Production release** of v0.20.3-dev.1 (PR #109), after the owner connected the domain and updated Supabase and Google. Release item: [#116](https://github.com/troinux-dev/birthdaywishes/issues/116). Deployment record: [docs/releases/v0.20.3.md](docs/releases/v0.20.3.md).

- **wishwellhq.co is Wish Well's address.** Share links, WhatsApp previews, sign-in and emails use it.
- **Old links keep working:** wishwellhq.vercel.app, birthdaywishes-tan.vercel.app and www.wishwellhq.co forward (308) to the same page on wishwellhq.co.
- People signed in on the old address sign in once more on wishwellhq.co. No database changes.
- **Confirmed after release (2026-12-29):** wishwellhq.co loads with share images on the new address; an old `/b/…` link forwards to the same page; Google sign-in reads "to continue to wishwellhq.co"; domain ownership verified in Google Search Console; the owner confirmed everything works. Google brand verification (app name **Wish Well**, logo) was submitted, so the sign-in screen will show the name once Google approves.

---

## [0.20.3-dev.1] - 2026-12-29 · Live domain: wishwellhq.co · [PR #109](https://github.com/troinux-dev/birthdaywishes/pull/109)

Item: [#102](https://github.com/troinux-dev/birthdaywishes/issues/102) · Release: [#116](https://github.com/troinux-dev/birthdaywishes/issues/116).

- **wishwellhq.co is the main address:** share links, WhatsApp previews, sign-in and emails use it. Old wishwellhq.vercel.app (and www.wishwellhq.co) links forward to the same page on wishwellhq.co.
- Production setting only: the dev site keeps its own address. No database changes.

---

## [0.18.0] - 2026-12-28 · Hide or delete content, guests vs wishes, Memories by month, security scans · [PR #62](https://github.com/troinux-dev/birthdaywishes/pull/62)

**Production release** of what's been built and tested on dev as v0.18.0-dev.1 to dev.7 (PRs #56, #58, #59, #60, #61, #63, #64). Released on 2026-12-28 after user testing on dev and the owner's go-ahead. Deployment record: [docs/releases/v0.18.0.md](docs/releases/v0.18.0.md).

- **Hide, show or delete photos, videos and wishes:**
  - From Customize, each item has a ⋯ menu.
  - Hidden items leave the public page, balloons, slideshow and Memories at once but stay for the owner, tagged "Hidden".
  - Delete gives 6 seconds to Undo.
  - Customize has a new **Wishes** pop-up that lists every wish, sealed ones included.
- **Views pop-up:**
  - **Guests vs wishes:** two bars per day for the last 7 days, with a legend, totals, the busiest day, and a tooltip on tap, hover or keyboard. Each day is a labelled button.
  - On a tall day, the tooltip sits beside the bar instead of covering the text.
  - The privacy note was already removed in v0.17.1.
- **One app font:** every app control (menus, pop-ups, guest controls, the wish form) is DM Sans on every theme, while theme fonts stay on the birthday page itself.
- **Theme pill on Home:** the theme shows as a pill with its colours beside the person's name.
- **Memories by month, across years:** month filters (All, then each month with counts, most recent first) replace the dates on the Memories tab. Each month gathers every year, names are A–Z, each card shows its year, and you can search memories by name.
- **Security scanning on every release:** a Security workflow runs on every PR and push to develop and main, plus weekly. It covers app guards (secrets, row-level security, definer functions, browser bundle), npm audit, review of new packages, gitleaks over the whole history, and CodeQL. The release flow now has a UAT stage on the dev site before production.
- **Marketing and planning:**
  - A looping 9:16 onboarding ad, with the files to rebuild it, in `docs/marketing/onboarding-ad/`.
  - The to-do list now has page transfer (with a proposed secure flow) and the ad's next steps.

**Database (applied to production before the merge, row counts unchanged):** migration `media_hidden_v0180`:
- `media.hidden boolean not null default false`;
- the public read rule for media skips hidden rows, while owners still see them.

Only this one addition; nothing existing changes or is removed.

**Why it matters:** owners control exactly what everyone sees, and can tell at a glance whether visitors turn into wishes.

---

## [0.20.2] - 2026-12-28 · Web: every screen centred · [PR #113](https://github.com/troinux-dev/birthdaywishes/pull/113)

**Production release** of v0.20.2-dev.1 (PR #111), after testing on dev and the owner's go-ahead. Release item: [#112](https://github.com/troinux-dev/birthdaywishes/issues/112). Deployment record: [docs/releases/v0.20.2.md](docs/releases/v0.20.2.md).

- On a computer, Calendar, New event, Alerts and Account are one centred column with the header lined up; Home keeps its wide grid; phones unchanged.
- No database changes.

---

## [0.20.2-dev.1] - 2026-12-28 · Web: every screen centred · [PR #111](https://github.com/troinux-dev/birthdaywishes/pull/111)

From user testing. Item: [#110](https://github.com/troinux-dev/birthdaywishes/issues/110) · Release: [#112](https://github.com/troinux-dev/birthdaywishes/issues/112).

- On a computer, Calendar, New event, Alerts and Account are now one centred column, with the header lined up with it, instead of sitting on the left. Home keeps its wide card grid; phones are unchanged.

---

## [0.20.1] - 2026-12-28 · Admin dashboard: explanations as tooltips · [PR #108](https://github.com/troinux-dev/birthdaywishes/pull/108)

**Production release** of v0.20.1-dev.1 and dev.2 (PRs #104, #107), after user testing on dev and the owner's go-ahead. Release item: [#105](https://github.com/troinux-dev/birthdaywishes/issues/105). Deployment record: [docs/releases/v0.20.1.md](docs/releases/v0.20.1.md).

- **Admin dashboard:** every explanation (who counts as active, chart descriptions, section notes) now sits behind an info icon beside its heading. Hover or tap to read; tap elsewhere or Escape to close. Numbers, live counts and empty states stay on the page.
- No database changes.

---

## [0.20.1-dev.2] - 2026-12-28 · Admin dashboard: all explanations as tooltips · [PR #107](https://github.com/troinux-dev/birthdaywishes/pull/107)

Item: [#106](https://github.com/troinux-dev/birthdaywishes/issues/106) · Release: [#105](https://github.com/troinux-dev/birthdaywishes/issues/105).

- Chart subtitles and section notes across Overview, Accounts, Finance and Reported pages now sit behind an info icon beside each heading. Hover or tap to read; tap elsewhere or Escape to close. Numbers, live counts and empty states stay on the page.

---

## [0.20.1-dev.1] - 2026-12-28 · Daily active users: explanation as a tooltip · [PR #104](https://github.com/troinux-dev/birthdaywishes/pull/104)

Item: [#103](https://github.com/troinux-dev/birthdaywishes/issues/103) · Release: [#105](https://github.com/troinux-dev/birthdaywishes/issues/105) · Design: board 34.

- The note on who counts as active (account users, guests, no names, emails or IP addresses kept) is now a tooltip on an info icon beside "Daily active users", instead of a line of text under the chart. Hover or tap to open; tap elsewhere or Escape to close.

---

## [0.20.0] - 2026-12-28 · App look on phones, pinned controls, folding calendar, daily active users · [PR #100](https://github.com/troinux-dev/birthdaywishes/pull/100)

**Production release** of v0.20.0-dev.1 to dev.10 (PRs #80, #82, #85, #88, #89, #91, #93, #95, #97, #99), after user testing on dev and the owner's go-ahead. Release item: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79). Deployment record: [docs/releases/v0.20.0.md](docs/releases/v0.20.0.md).

- **Feels like an app on phones:**
  - full screen on the first touch;
  - Wish Well blue home-screen icon and colours;
  - a fixed app frame where only the content scrolls.
- **Header shrinks while you scroll** and comes back at the top.
- **Pinned while you scroll:** the Events dates, the Memories month filters, and your name and email on Account.
- **Calendar:**
  - The month shows in full only if it and your events fit on the screen; otherwise it folds to one week, and it folds as you scroll.
  - Show month / Hide month opens or folds it at any time.
  - The title is now "Event calendar".
- **Account tab:**
  - The title is now "Account".
  - Plan & billing folds and opens on tap.
  - The Admin entry lives here only, with "N to review".
- **Admin › Accounts:** a daily active users chart (account users vs guests, 7/30/90 days). It counts people once a day by one-way codes only.
- **Database:** new `daily_activity` table and three functions; `record_view` counts the visitor. Applied on production before the merge.

---

## [0.20.0-dev.10] - 2026-12-28 · Calendar: the month folds to fit your events · [PR #99](https://github.com/troinux-dev/birthdaywishes/pull/99)

From user testing. Item: [#98](https://github.com/troinux-dev/birthdaywishes/issues/98) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 33.

- **Fits without scrolling:** the full month shows only if it and your events fit on the screen; otherwise the Calendar opens folded to one week.
- **Folds on scroll:** start scrolling and the month folds to a week that stays at the top.
- **Show month / Hide month:** a button beside the legend opens or folds it any time.
- Replaces the overlay bar from dev.4–dev.8. No database changes.

---

## [0.20.0-dev.9] - 2026-12-28 · Titles: Event calendar and Account · [PR #97](https://github.com/troinux-dev/birthdaywishes/pull/97)

From user testing. Item: [#96](https://github.com/troinux-dev/birthdaywishes/issues/96) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 33.

- The Calendar header now reads **Event calendar** instead of the big month and year; the month still shows above the grid.
- The Account tab's header reads **Account** instead of "Your account".

---

## [0.20.0-dev.8] - 2026-12-28 · Calendar: the slim bar now shows with few birthdays · [PR #95](https://github.com/troinux-dev/birthdaywishes/pull/95)

From user testing. Item: [#94](https://github.com/troinux-dev/birthdaywishes/issues/94) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 33.

- With only a few birthdays the Calendar couldn't scroll far enough for the month to leave the screen, so the slim week bar never appeared. The page now always keeps room for the month to scroll away.

---

## [0.20.0-dev.7] - 2026-12-28 · Calendar bar: month name shows once · [PR #93](https://github.com/troinux-dev/birthdaywishes/pull/93)

From user testing. Item: [#92](https://github.com/troinux-dev/birthdaywishes/issues/92) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 33.

- With the full month open, the bar no longer repeats the month and year; the month's own header names it. Folded back to a week, the bar names the month again.

---

## [0.20.0-dev.6] - 2026-12-28 · Account tab: name pinned, Plan & billing folds · [PR #91](https://github.com/troinux-dev/birthdaywishes/pull/91)

From user testing. Item: [#90](https://github.com/troinux-dev/birthdaywishes/issues/90) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 33.

- **Name and email stay in view:** the name, email and avatar card pins under the header while you scroll, slimmer and with a soft shadow.
- **Plan & billing folds:** one row showing your plan; tap it to see the plan, Billing history and Payment method, and tap again to fold.
- No database changes.

---

## [0.20.0-dev.5] - 2026-12-28 · Daily active users on the admin Accounts tab · [PR #89](https://github.com/troinux-dev/birthdaywishes/pull/89)

Item: [#86](https://github.com/troinux-dev/birthdaywishes/issues/86) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 34 · Docs: `docs/features/admin-daily-active-users.md`

- **New chart after the KPI tiles:** people who used Wish Well each day, as stacked bars of account users (blue) and guests (orange), over 7, 30 or 90 days. Tap a bar for the numbers; a summary gives today's numbers and the daily average.
- **Counting:** account users when they open the app or a page signed in, guests when they open a birthday page. Each person counts once a day.
- **Private:** only one-way codes are kept, never names, emails, IP addresses or pages. Admins get daily totals only.
- **Database:**
  - new table `daily_activity`;
  - new functions `note_activity` (internal), `touch_activity`, `admin_daily_active`;
  - `record_view` now counts the visitor.
  
  Applied on dev; production at release. ERD/UML updated.

---

## [0.20.0-dev.4] - 2026-12-28 · Pinned while you scroll · [PR #88](https://github.com/troinux-dev/birthdaywishes/pull/88)

From user testing of the shrinking header. Item: [#87](https://github.com/troinux-dev/birthdaywishes/issues/87) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 33.

- **Dates and month filters stay in view:** on Home, the Events dates strip and the Memories month filters pin under the header while the list scrolls.
- **Calendar bar:** once the month scrolls away, a slim bar shows the month and the week you're in. Tap it for the full month over the list; pick a day or Hide month to fold it back.
- **Admin on the Account tab only:** the Admin card is gone from Home. The Account tab's Admin row shows "N to review" when pages are reported.
- No database changes.

---

## [0.20.0-dev.3] - 2026-12-28 · Header that shrinks on scroll · [PR #85](https://github.com/troinux-dev/birthdaywishes/pull/85)

From user testing of the fixed app frame. Item: [#84](https://github.com/troinux-dev/birthdaywishes/issues/84) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 32.

- **Full at the top, slim while scrolling:** once the content scrolls, the blue header becomes a slim bar:
  - the date hides;
  - the logo stays;
  - the title moves up beside it, smaller;
  - the search or action becomes compact.
  
  Back at the top, the full header returns. On Home it gives over 100 px back to the content.
- Works on Home, Calendar, New event, Alerts, Account and the transfer link. Tabs and search keep working while it's slim. Two thresholds stop it flickering, and there's no animation when reduced motion is on.
- No database changes.

---

## [0.20.0-dev.2] - 2026-12-28 · Fixed app frame on phones · [PR #82](https://github.com/troinux-dev/birthdaywishes/pull/82)

From user testing of #78. Item: [#81](https://github.com/troinux-dev/birthdaywishes/issues/81) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79).

- **A fixed app frame:** the page no longer scrolls like a website. The blue header (title, tabs, search) and the bottom menu stay put, and only the cream content area scrolls inside the frame.
- Full screen on the first touch, the blue browser colour, the new icons and the safe areas are unchanged.
- The requirements doc (R5), the feature table and board 30 are updated. No database changes.

---

## [0.20.0-dev.1] - 2026-12-28 · App look and feel on phones · [PR #80](https://github.com/troinux-dev/birthdaywishes/pull/80)

**On dev for user testing.** Item: [#78](https://github.com/troinux-dev/birthdaywishes/issues/78) · Release: [#79](https://github.com/troinux-dev/birthdaywishes/issues/79) · Design: board 30 · Docs: [docs/features/full-screen-app.md](docs/features/full-screen-app.md).

- **Full screen on the first touch (Android phone browsers):**
  - The address bar and browser menus go, and the phone's status bar (time, battery) stays.
  - The touch still does what was tapped.
  - It comes back on the next touch after a file picker, share sheet or the back gesture.
  - Turning it off (More › Fullscreen, guest controls, F) is respected until it's turned on again.
  - A small "Tap anywhere for full screen" hint shows until it's on.
- **Bars tuck away on scroll:** app screens now scroll the page itself instead of a frame inside it, so phone browsers hide their bars as you scroll. On iPhone, Safari shrinks to a small strip. Nothing scrolls behind an open sheet.
- **Wish Well blue:**
  - the browser colour matches the header on app screens;
  - opened from the Home Screen, the opening screen and status bar are blue, with a rounded app tile instead of a black square;
  - a new full-bleed icon for launchers that crop icons.
- **Edge to edge:** content stays clear of the notch and status bar (`viewport-fit=cover`, safe-area padding).
- Computers are unchanged. No database changes.
- Also merges `main` (v0.19.0) back into `develop`.

---

## [0.19.0] - 2026-12-28 · Page transfer, Alerts with Undo, project board tracking · [PR #77](https://github.com/troinux-dev/birthdaywishes/pull/77)

**Production release** of v0.19.0-dev.1 to dev.5 (PRs #65, #70, #72, #74, #76), after user testing on dev and the owner's go-ahead. Release item: [#67](https://github.com/troinux-dev/birthdaywishes/issues/67). Deployment record: [docs/releases/v0.19.0.md](docs/releases/v0.19.0.md).

- **Transfer a page** (Page › More › Transfer page):
  - Type the new owner's email and choose whether to keep a view-only copy. The app shows a one-use link to share yourself; Copy and Share add a short note on how to use it.
  - Only that email, verified, can accept, once, within 24 hours. Every photo, video and wish moves, and the guest link stays the same.
  - Anyone else sees "This link isn't for this account".
- **Alerts:** transfer and moderation notices are in Alerts, with **OK**. The old owner's "page was transferred" alert also has **Undo** for 24 hours. The new owner is told if it went back, with OK only. The Events tab shows birthdays only.
- **View only:** pages you gave away and kept show on Home and in Memories tagged View only, with a "View only · owned by …" bar on the page.
- **Tracking:**
  - Every feature, fix and release is an issue with a user story, acceptance criteria, design and docs, linked to its PR and synced to the project board.
  - Issue templates are added.
  - A [feature table](docs/feature_table.md) lists every feature and its release.
  - The ERD and UML are updated, and a Google Play Store plan is recorded (#68).

**Database (applied to production before the merge, row counts unchanged):** migrations `page_transfer_v0190` and `transfer_alerts_v0190_dev5`. They only add things; nothing existing changes or is removed.

---

## [0.19.0-dev.5] - 2026-12-28 · Transfer notices in Alerts with OK and Undo · [PR #76](https://github.com/troinux-dev/birthdaywishes/pull/76)

From user testing of page transfer (#66). Item: [#75](https://github.com/troinux-dev/birthdaywishes/issues/75). Design: board 29, screen 5.

- **Notices are in Alerts, not Events:** "…’s page was transferred", "…’s page is yours now" and "…’s page went back" show on the Alerts tab, which has the badge. So do moderation notices, which already appeared there. The Events tab shows birthdays only.
- **OK and Undo:**
  - Every notice has **OK**, which moves it to Viewed, where it can be restored.
  - The old owner's "…’s page was transferred" also has **Undo · time left** while the 24 hours last. Undo asks you to confirm, gives the page back and clears that alert.
  - The new owner then gets "…’s page went back" with **OK** only, because they can't undo.
- **Events:** the Transferred card and the Undo row on view-only cards are gone. The View only card stays.
- **Docs:** ERD and UML updated. That covers `owner_notices.transfer_id`, the transfer sequence through Alerts, the app structure (TransferSheet, /t link page, view-only card and bar, Alerts notices) and the access table. Requirements R7 and R9 are updated.

**Database (applied to dev):** migration `transfer_alerts_v0190_dev5`.
- Adds `owner_notices.transfer_id` (nullable, links to `page_transfers`).
- `accept_page_transfer` sets it and says "undo from Alerts".
- `undo_page_transfer` clears that alert.

---

## [0.19.0-dev.4] - 2026-12-28 · Feature table · [PR #74](https://github.com/troinux-dev/birthdaywishes/pull/74)

- **Docs:** [docs/feature_table.md](docs/feature_table.md) lists all 39 features, oldest first. Each row has a number, a link to its issue (or its PR, for features from before issues were used), the production version that released it, the feature name and a short description.
- Page transfer, project board tracking and this table show as "v0.19.0 (on dev)". The Play Store item shows as "Not started".
- The tracking rules now say every new feature adds a row in its own PR.
- No app or database changes.

---

## [0.19.0-dev.3] - 2026-12-28 · Issue templates: user story, acceptance criteria, design, docs · [PR #72](https://github.com/troinux-dev/birthdaywishes/pull/72)

- **Process:** New issue now offers three templates. Blank issues are turned off.
  - **Feature request:** user story, acceptance criteria, design, docs, PR, release.
  - **Bug report:** what happened, what should happen, steps, acceptance criteria, design, docs, PR, release.
  - **Release:** items, production checklist.
- [docs/process/tracking.md](docs/process/tracking.md) now says every issue needs a user story, acceptance criteria, design and docs before work starts.
- No app or database changes.

---

## [0.19.0-dev.2] - 2026-12-28 · Track every feature, fix and release on the project board · [PR #70](https://github.com/troinux-dev/birthdaywishes/pull/70)

- **Process:** every feature request, bug fix and release now has an issue on the [project board](https://github.com/users/troinux-dev/projects/1), and every pull request is added too.
  - Items are **In progress** while being built and **Done** once deployed to develop. Each one is then listed in its release.
  - A release is **In progress** while on develop and **Done** once in production.
  - Each item links its PR, docs and design. Rules: [docs/process/tracking.md](docs/process/tracking.md).
- **Automation:** `.github/workflows/project-board.yml` adds issues and PRs to the board and sets their Status. It runs on every issue or PR change, daily, or by hand. It needs a `PROJECT_TOKEN` secret (the steps are in the doc). Until then it only warns.
- No app or database changes.

---

## [0.19.0-dev.1] - 2026-12-28 · Transfer a page with a magic link · [PR #65](https://github.com/troinux-dev/birthdaywishes/pull/65)

**On dev for user testing.** Design: board 29. User stories and requirements: [docs/features/page-transfer.md](docs/features/page-transfer.md).

- **Page › More › Transfer page:**
  - The owner types the new owner's email and chooses **Keep it, view only** (the default) or **Remove it from my account**.
  - The app then shows a one-use link with **Share** and **Copy**. Both include a short note explaining what the link does and how to accept it.
  - Wish Well never sends the link by SMS or email.
- **Opening the link (/t/…):**
  - Signed out: sign in or sign up first. After verifying a new account, Home brings you back to the link.
  - Right account: a preview of the page, then **Accept the page** and "It's yours now". Every photo, video and wish moves, and the guest link stays the same.
  - Any other account sees "This link isn't for this account" and nothing about the page.
- **After the transfer:**
  - If the old owner kept a copy, the page stays on their Home (then in Memories) tagged **View only · owned by …**, with a slim View-only bar on the page.
  - If they removed it, a **Transferred** card shows on Home for 24 hours.
  - Either way the old owner can **Undo** for 24 hours, and both people get a notice on Home.
- **Waiting transfers** show on the page's Home card with Cancel. Making a new link stops the old one.
- **Safety:**
  - The link works only for the invited, verified email, once, within 24 hours.
  - Only a hash of its secret is stored.
  - One pending transfer per page, at most 5 links per page per day.
  - Hidden or reported pages can't be transferred, and the new owner can't pass the page on during the undo window.
  - Ownership changes only inside the transfer functions.
- **To-do:** a Google Play Store plan for Android.

**Database (applied to dev):** migration `page_transfer_v0190`. New tables `page_transfers` and `page_viewers`, and new transfer functions. The owner guard now allows an owner change only inside a transfer. Nothing existing is removed. ERD and UML are updated.

---

## [0.18.0-dev.7] - 2026-12-28 · Security scans on every release, UAT stage, Memories across years · [PR #64](https://github.com/troinux-dev/birthdaywishes/pull/64)

**Dev only, not in production; waiting for user testing.**

- **Security scanning on every release to DEV and PRD.** A new **Security** workflow runs on every pull request and every push to `develop` and `main`, plus weekly. A failing job blocks the change.
  - **App guards** (`scripts/security/check.sh`):
    - server secrets stay in server code and never get a browser name;
    - committed env files hold only public values;
    - no secret-shaped strings are in the repo;
    - every table has row-level security, and every definer function pins its `search_path`;
    - `anon` has no direct writes;
    - HTML injection only where reviewed;
    - the built browser bundle contains no secrets.
  - **Dependencies:** npm audit (high in production packages, critical in any), plus review of newly added packages.
  - **Secrets:** gitleaks over the whole git history.
  - **Code scanning:** CodeQL, security-extended.
  - Each guard was proven against planted problems before switching on. The release checklist adds the Supabase security advisors for the environment being released. Runbook: `docs/process/security.md`.
- **Release flow updated** (README "How a change reaches production", and `docs/process/branching-and-deploys.md`): every change lands on `develop` → dev site for **UAT** → a bug sends it back as a fix PR → only when there are no bugs and the owner says go does the draft release PR go to `main`. The production database is migrated first, with security gates at both stages.
- **Memories across years (board 28):**
  - Month filters show just the month, and each one gathers that month from every year ("September · all years").
  - Months are ordered most recent first, with names A–Z within each.
  - Each card shows the year, and the search box reads "Search memories by name" to narrow it down.
- Reviewed `dangerouslySetInnerHTML` in `Decor.tsx` (built-in theme artwork only), now annotated.

**Database:** none.

**Why it matters:** a release can't quietly leak data, nothing reaches production without being tested on dev first, and owners can find any past birthday by month and name.

---

## [0.18.0-dev.6] - 2026-12-28 · One app font, theme pill, Memories by month · [PR #63](https://github.com/troinux-dev/birthdaywishes/pull/63)

**Dev only, not in production; waiting for user testing.** From design feedback, boards 24 and 28.

- **Fonts are consistent:**
  - The app's own controls use DM Sans everywhere: the owner's menu, every pop-up (Customize, Photos & videos, Wishes, Page details, Invite, Report), the guest controls, the wish form, notes and menus.
  - Before, on a themed page they switched to the theme's fonts (for example Nunito and Luckiest Guy on Sky Sprint).
  - Admin codes and the `{age}` placeholder drop the typewriter font.
  - Theme fonts stay where they belong: the birthday page itself (name, countdown, wish cards, slideshow). The wish you're writing still previews in the wish card's own font.
- **Theme pill on Home (board 24):** the theme is no longer "/ Sky Sprint" after the person's name. It's a small pill beside the name, with a dot in the theme's two main colours. Screen readers hear "Theme: Sky Sprint".
- **Memories by month (board 28):**
  - On the Memories tab, the week of dates is replaced by month filters: All, then each month newest first, with counts.
  - Memories are grouped under month headings and sorted by name within each month.
  - Search still works inside a month. The filters only appear when there's more than one month to choose from.

**Database:** none.

**Why it matters:** the app feels like one product on every page, and owners can find a past celebration by when it happened.

---

## [0.18.0-dev.5] - 2026-12-27 · Hide, show or delete photos, videos and wishes · [PR #61](https://github.com/troinux-dev/birthdaywishes/pull/61)

**Dev only, not in production; waiting for user testing.** Owners can now take any photo, video or wish off their public page.

- **Photos & videos:**
  - Each item has a ⋯ menu: **Hide from the page** / **Show on the page**, and **Delete for good**.
  - Hidden items stay in the list for the owner, dimmed with a "Hidden" tag.
  - Filters show All · Shown · Hidden, with counts.
- **Wishes:** a new Customize row opens a pop-up listing every wish (sealed ones too), with the same menu and filters.
- **Hide is instant:**
  - The item leaves the page, balloons, slideshow and Memories straight away.
  - A note confirms it, with **Undo**.
  - Guests never see hidden items, or a gap where they were.
- **Delete waits 6 seconds for Undo** before really removing the item, and the file too for photos and videos. Closing the pop-up finishes it straight away.
- Works on phones (bottom sheet, 44 px targets) and desktop (centred card; the menu never gets cut off).

**Database (dev applied; production only at release, after your go-ahead):**
- new column `media.hidden` (default false);
- the public read rule for media now skips hidden rows, while owners still see them.

Wishes already had `hidden`. ERD and UML are updated.

**Why it matters:** owners stay in control of what everyone sees on the big day.

---

## [0.18.0-dev.4] - 2026-12-24 · Onboarding ad and a tooltip fix · [PR #60](https://github.com/troinux-dev/birthdaywishes/pull/60)

**Dev only, not in production.**

- **Onboarding ad:** a 26.8 s looping 9:16 video for TikTok, Reels and Status, made from real app screens. It goes from a hook, through six steps (add a birthday, customise, invite, sealed wishes, celebrate, see who's joined), to a "Coming soon" page-transfer card and an end card. The video and everything needed to rebuild it are in `docs/marketing/onboarding-ad/`.
- **To-do list:** the onboarding ad is added alongside page transfer.
- **Fix:** on the views chart, the tooltip for a tall day now sits beside the bar instead of covering the text above the chart.

**Database:** none.

**Why it matters:** new users see in under 30 seconds what Wish Well does and how to start.

---

## [0.18.0-dev.3] - 2026-12-24 · To do: page transfer · [PR #59](https://github.com/troinux-dev/birthdaywishes/pull/59)

**Docs only.** Adds **Transfer a page to the birthday person** to `docs/process/todo.md`, with a proposed secure flow:
- A starts the transfer and confirms with an email code;
- B accepts while signed in with the invited email, plus a code shown on A's screen;
- the handover happens all at once, with 24 hours to undo and optional co-host.

**Database:** none yet (planned tables and functions are listed).

**Why it matters:** the person whose birthday it is can own their page and its memories.

---

## [0.18.0-dev.2] - 2026-12-23 · Guests vs wishes chart · [PR #58](https://github.com/troinux-dev/birthdaywishes/pull/58)

**Dev only, not in production.** From the design comment on board 25: a grouped bar chart of guests vs wishes over time.

- **Two bars per day:** new guests (blue) and new wishes (gold), for the last 7 days in the page's time zone, with a legend.
- **The line under the title says it in words:** "19 guests and 2 wishes this week. Busiest day: Mon 21 Dec."
- **Numbers** appear only on each series' busiest day. Tap, hover or Tab to a day to see both numbers and the date. Each day is a labelled button ("Sun 20 Dec: 2 guests, 0 wishes").

**Database:** none (wishes per day are counted from wishes the owner can already read).

**Why it matters:** an owner can see whether people who open the link go on to leave a wish, and when to nudge them.

---

## [0.18.0-dev.1] - 2026-12-23 · Clearer 7-day views chart · [PR #56](https://github.com/troinux-dev/birthdaywishes/pull/56)

**Dev only, not in production.** From design comments on board 25.

- **The chart says what it shows:**
  - A header gives the week's total ("19 this week").
  - A line names the busiest day ("Busiest day: Mon 21 Dec, 8 new guests"). With no guests yet, it says so and suggests sharing the link.
- **Easier to read:**
  - Thinner bars on one baseline.
  - Numbers only on the busiest day and today, rather than on every bar.
  - Empty days show as a short grey line.
  - Each day shows its weekday and date, with today in bold and a darker blue.
- **Tap, hover or Tab to a day** to see its number and date in a small label. Each day is a labelled button, so screen readers hear every day's count too.
- **Privacy note removed** from the views pop-up (the privacy policy still explains it).
- **Housekeeping:** `main` (v0.17.0) is merged back into `develop`, so the next release merges cleanly.

**Database:** none.

**Why it matters:** an owner sees at a glance whether the invite is working and which day it took off.

---

## [0.17.0] - 2026-12-23 · Calendar, reminders, guest views, notifications and a new look · [PR #55](https://github.com/troinux-dev/birthdaywishes/pull/55)

**Production release** of everything built and tested on dev in v0.17.0-dev.1 to dev.11 (PRs #44–#54).

- **A new look:** sky blue as the main colour, gold second and purple third, with white sections. A floating bottom menu runs on every signed-in screen: Home, Calendar, New event, Alerts, Account. Owners on their own page get Home, Live, Customize, Invite and More. Guests keep today's page.
- **Home:** Events and Memories tabs, search, a week strip, and cards showing **how many guests have seen each page**. Each device counts once, private browsing included, and the owner's own visits never count. A pop-up shows the last 7 days. The counts refresh by themselves.
- **Calendar:** saved birthdays of friends and family alongside your pages. Add a birthday, move between months with arrows or a swipe, jump back to Today, and add everything to your phone calendar.
- **Alerts:** reminders 30, 10 and 5 days before by default (changeable per page and per birthday). Mark one or all as viewed.
- **No duplicate pages:** Calendar and Alerts offer Create page only for upcoming birthdays without a live page, and New event refuses a second live page for the same person and day.
- **Try before signing up:** build a page first; the draft is kept in that browser for 1 hour and becomes a real page after sign-up.
- **Notifications:** turned on from a gentle card or in Account. Owners get one a day at most, before birthdays, when pages open and when new wishes arrive. Guests who left a wish can choose to be told on the big day and when the Memories open 48 hours later, no account needed.
- **Add to Home Screen:** asked once per device. The notification card comes back every 5 days until it's turned on.
- **Daily reminder job** (email + notifications), switched on per environment once its keys are set (see `docs/process/todo.md`).
- **Privacy policy** updated for view counting and notifications.

**Database (applied to production before this merge, migration `release_v0170`):**
- new tables `saved_birthdays`, `notification_prefs`, `page_alert_prefs`, `guest_reminders`, `reminder_log`, `page_views` and `push_subscriptions`;
- functions `remind_me`, `forget_me`, `record_view`, `my_page_views`, `push_on` and `push_off`.

All of it is new; nothing changes how existing pages, wishes or accounts behave. ERD and UML: `docs/architecture/data-model.md`.

**Why it matters:** people come back without having to remember dates, owners can see whether their invite is landing, and guests see their wish arrive on the day.

---

## [0.17.0-dev.11] - 2026-12-23 · Create page only when there's no live page · [PR #54](https://github.com/troinux-dev/birthdaywishes/pull/54)

**Dev only, not in production.** Requested: a page that's still live shouldn't get made again by mistake.

- **Calendar:** the "Page made" label is gone. **Create page** shows only for saved birthdays whose upcoming birthday has no live page (counting down or celebrating). Once last year's page is in Memories, next year's birthday can get a new one.
- **Alerts:** a saved birthday whose page is already live gets no "Create page" reminder (the page's own alerts cover it), and the badge counts the same way.
- **New event refuses a duplicate.** Making a page for a name and date that already has a live page shows "Tumi already has a page for 24 December, and it's still live" with a link to it, and nothing is created. A different person on the same day works as normal.

**Database:** none.

**Why it matters:** guests only ever get one link per birthday, so no wishes get split across two pages.

---

## [0.17.0-dev.10] - 2026-12-23 · Gentle prompts, notifications on owners' devices, guest card, menu everywhere · [PR #53](https://github.com/troinux-dev/birthdaywishes/pull/53)

**Dev only, not in production.** Requested after testing dev.

- **Add to Home Screen: asked once.** The card shows only if Wish Well isn't installed, and only once ever on that device. Account keeps the Add to Home Screen row.
- **"Never miss a birthday" card for owners:**
  - It comes back every 5 days until notifications are on for that device, then never again.
  - Turn on asks the browser's permission only at that tap.
  - It never shows on the same visit as the Home Screen card.
  - On iPhone it shows only once Wish Well is on the Home Screen (Apple's rule).
- **Notifications on this device** switch in Account › Notifications.
- **The daily job now also sends one notification a day per person** to each device they turned on. It carries the same items as the email (saved birthdays coming up, pages opening, new wishes) and works with email off. Dead devices are removed.
- **Guests:** on a page where that browser left a wish, a gentle "See your wish on the big day" card offers two notifications, no account needed: one when the wishes open, one when the Memories are ready 48 hours later. It comes back every 5 days until it's on, and stops once the Memories begin. Right after leaving a wish, the sealed card still offers Remind me.
- **The floating menu is now on every signed-in screen**, including admin (Account selected), privacy and terms. Signed-out visitors and guests on a page keep today's layout.
- **Guest views (fix from testing):**
  - Home refreshes the counts every 30 seconds and when you come back to the tab.
  - The empty row says your own visits don't count. Visits while signed in as the owner aren't counted, which is why testing from your own account showed no change.
- **Privacy policy** explains view counting and notifications.

**Database (dev applied, production at release):**
- table `push_subscriptions` (owners can read their own rows);
- `push_on(endpoint, p256dh, auth)` and `push_off(endpoint)`.

ERD and UML are updated.

**Why it matters:** people come back without having to remember, guests see their wish land on the day, and the app feels like one app everywhere.

---

## [0.17.0-dev.9] - 2026-12-23 · Guest views per page on Home · [PR #52](https://github.com/troinux-dev/birthdaywishes/pull/52)

**Dev only, not in production.** Requested: each page on Home shows how many guests have seen it, counted once per device, with private and normal browsing on one device counting as one.

- **Home cards:** each card now has a row like “23 guests have seen it · +5 today”. Pages with no guests yet say so and offer Invite.
- **Views pop-up:** tap the row to see guests, new today, wishes, and a bar for each of the last 7 days (in the page's time zone), plus **Invite more guests**. It's a bottom sheet on phones and a centred card on desktop.
- **Unique per device:**
  - A view is matched by either the browser's stable traits plus network, which a private window shares, or a random id kept in the browser, which survives a change of network.
  - Refreshing, private windows and switching Wi-Fi to mobile data don't add to the count.
  - The owner's own visits never count.
- **Privacy:** only one-way hashes are stored, salted with the page id, so a device can't be followed from page to page. Nobody can read the table directly; owners only get counts. Admins see nothing new.

**Database (dev applied, production at release):**
- table `page_views`, row-level security on with no policies;
- `record_view(slug, traits, local)` for guests (input checked; capped at 5,000 devices a page and 300 new a day);
- `my_page_views()` for owners.

ERD and UML are updated in `docs/architecture/data-model.md`.

**Why it matters:** owners can see whether the invite is landing, and nudge more people before the big day.

---

## [0.17.0-dev.8] - 2026-12-23 · Try before sign-up, reminders job, guests' Remind me, Add to Home Screen · [PR #51](https://github.com/troinux-dev/birthdaywishes/pull/51)

**Dev only, not in production.** The remaining user-journey decisions, plus two requests from testing.

- **Try it first (no account).** “Start your own Wish Well” opens New event straight away for people who aren't signed in. The draft lives only in that browser for 1 hour: no link, photos or wishes, nothing in the database, so it can't touch real pages. **Save & create my account** opens sign-up. Once signed in (on the same device), the draft becomes a real page, is saved to the Calendar, and you land on it with Customize open. Expired drafts are dropped.
- **Guests' “Remind me”** on the sealed-wish card, with no login. Two browser notifications: when the wishes open on the big day, and when Memories begin. They can turn it off again. On iPhone the card explains Add to Home Screen first. Hidden until the notification keys are set.
- **Daily reminder job** (`/api/cron/reminders`, Vercel Cron at 09:00 SAST). One email per person per day listing saved birthdays on a reminder day, own pages opening on a reminder day, and new wishes from the last 24 hours. It also sends guests' two notifications. Every part is off until its server-only keys are set; it never sends twice, and retries after a failed send. Setup: [docs/process/reminders-setup.md](docs/process/reminders-setup.md).
- **Mark alerts as viewed** (from testing): ✕ on each alert and **Mark all as viewed**. Viewed alerts leave the list; a “Viewed” toggle can restore them. The next reminder step for the same person shows up as new.
- **Add to Home Screen** (from testing): a gentle card a few seconds in. It offers one-tap Install on Chrome, Edge and Android, or Share → Add to Home Screen on iPhone. It never shows once installed, and stays away for 14 days after “Not now”. Account has an **Add to Home Screen** row too. The app now has a full web manifest (192/512 icons, standalone).
- **Sign-in page** uses the sky blue primary.

**Database:** none (uses `guest_reminders`, `reminder_log`, `remind_me`, `forget_me` already on dev).

**Why it matters:** fewer steps to a first page, a reason for guests and owners to come back, and Wish Well one tap away on the phone.

---

## [0.17.0-dev.7] - 2026-12-23 · Sky blue primary colour · [PR #50](https://github.com/troinux-dev/birthdaywishes/pull/50)

**Dev only, not in production.** Owner feedback: use sky blue.

- **Primary is now sky blue** (#38B6FF): buttons, the menu's selected circle and highlights. Text and icons on sky blue are dark navy (#0A2540) so they stay easy to read. Links use a deeper sky blue (#0B7BC1).
- **Header** is a sky-to-deep-blue gradient. Gold stays second, purple a small accent, and panels stay white.

**Database:** none.

**Why it matters:** a lighter, friendlier blue that matches the logo, and still readable.

---

## [0.17.0-dev.6] - 2026-12-23 · Blue and gold app colours, white panels · [PR #49](https://github.com/troinux-dev/birthdaywishes/pull/49)

**Dev only, not in production.** Owner feedback: the purple felt too “AI”.

- **Primary blue** (#2563EB): the menu's selected circle, main buttons, links and focus rings. **Secondary gold** (#FFC94A): the selected tab underline, saved-birthday dots, celebration cards. **Tertiary purple** (#9B6BFF): small accents only (Memories chip, the logo).
- **White panels**: sheets, the floating menu and pop-ups are plain white instead of cream.
- **Deep blue header** gradient and navy text replace the purple ones. Birthday page themes are unchanged.

**Database:** none.

**Why it matters:** a calmer, more trustworthy look that matches the logo's blue and gold.

---

## [0.17.0-dev.5] - 2026-12-23 · Calendar, saved birthdays, Alerts › Schedules and Notifications · [PR #48](https://github.com/troinux-dev/birthdaywishes/pull/48)

**Dev only, not in production.** Design boards 9–13, 16, 17 and 22.

- **Saved birthdays.** Calendar → **Add a birthday**: name, surname, day and month, optional year born, who they are, and reminders. Use the account default or pick 30 / 10 / 5 / 1 days / on the day. You can edit or remove a birthday; the same person on the same day is only saved once.
- **Easier month changes** (from testing on dev): big ‹ › buttons, swipe left/right on the grid, and a **Today** button.
- **Calendar** shows saved birthdays as gold dots next to your pages, each with **Create page** (pre-fills New event), or “Page made” once there is one. **Add all to my phone calendar** downloads an .ics file: each birthday repeats yearly with an alarm on each reminder day.
- **Alerts** now include saved-birthday reminders (“Mom's birthday is in 12 days” · Create page). The badge counts everything unseen.
- **Alerts › Schedules:** the account default (a link to Account) and a schedule for each live page (reminders before it opens; new wishes as they come / daily / off) and each saved birthday.
- **Account › Notifications pop-up:** before a birthday (30/10/5/1/on the day), new wishes (as they come / daily summary / off), send to (In Wish Well, Email, Phone calendar), and send time in your time zone.
- **New event:** “Search saved birthdays by name” fills the form. A new birthday is saved to the Calendar automatically (“saved to your Calendar for next time”).
- **Ask for 3 birthdays** (journey decision): a card on Home after your first page, and an optional link in the after-create steps. It can be skipped.
- **ERD and UML:** [docs/architecture/data-model.md](docs/architecture/data-model.md), the data model, access rules, app structure and reminder flows. Updated with every database design from now on.

**Database:** uses the v0.17.0 tables already on the dev project (`saved_birthdays`, `notification_prefs`, `page_alert_prefs`). No new migration. Email sending and guest notifications come in the next PR.

**Why it matters:** people come back because Wish Well reminds them before birthdays they care about, with one tap to make a page.

---

## [0.17.0-dev.4] - 2026-12-23 · `develop` branch and short setting names · [PR #47](https://github.com/troinux-dev/birthdaywishes/pull/47)

**Dev only, not in production.**

- **`develop` replaces `dev`** as the integration branch, matching the dev Vercel project's Production Branch. The Changelog check, pre-release tags and the docs now name `develop`.
- **Short setting names:** the app reads `NEXT_APP_ENV`, `NEXT_SITE_DOMAIN`, `NEXT_SUPABASE_URL`, `NEXT_SUPABASE_PUBLISHABLE_KEY` and `NEXT_GOOGLE_CLIENT_ID` (or the `NEXT_PUBLIC_` names, or no prefix). A name set in Vercel wins over `.env.production`. Mapped in `next.config.ts`.
- **Docs** explain that these values are public by nature (the browser needs them), and where real secrets live instead.

**Database:** none.

**Why it matters:** the dev Vercel project builds `develop` with its own database using the names already set in Vercel.

---

## [0.17.0-dev.3] - 2026-12-23 · The new menu: Home, New event, owner menu and pop-ups · [PR #46](https://github.com/troinux-dev/birthdaywishes/pull/46)

**Dev only, not in production.** Builds the v0.17.0 menu from the design canvas (“Menu” page, boards 1–22).

- **Floating notch menu.** Five tabs on a rounded bar floating above the page. The selected tab sits in a notch with its icon in a purple circle, inside the bar. Phones use the full width less 12 px; desktop uses 560 px at the bottom centre.
- **Dashboard menu** (signed in): Home · Calendar · New event · Alerts · Account.
  - **Home:** **Events / Memories** tabs (Memories only once a page has ended), search, a week strip, and event cards with status, time left, wish count and progress. Each card's ⋯ has Invite, Copy link, Open and Delete. Notices, the hidden-page review request and the admin link stay.
  - **New event:** name, surname, birthday (day, month, year born), and a theme with live preview. Create takes you straight to the new page. Reminder links can pre-fill it.
  - **Calendar:** month view of your pages with Coming up. Saved birthdays arrive in the next update.
  - **Alerts:** notices, hidden pages, pages opening soon and today's celebrations, each with one tap to act. The badge clears once seen.
  - **Account:** name, email and sign-in (password reset link), plan & billing, Admin for admins, and log out.
- **Owner's page menu:** Home · Live · Customize · Invite · More. Guests keep today's page and dock, unchanged.
  - **Live:** Countdown, Celebrate and Slideshow, each only when it applies (previews during the countdown).
  - **Customize:** opens pop-ups for Page details, Update theme, Photos & videos and Leave a wish, plus **All settings** (the full Customize panel, so nothing is lost).
  - **Invite:** today's share sheet.
  - **More:** Copy link, Fullscreen, All settings and Sign out.
  - On desktop the menu hides while the screen is idle (countdown, celebration, slideshow) and comes back on mouse move.
- **Where people land:** a new account with no pages goes to New event (once per visit). Returning users land on Home. After creating a page you land on it with “✓ … page is live” and Customize · next steps open (0 of 4).
- **Page details pop-up:** name, surname, birthday and year, time zone, welcome line, the link (it stays the same), Save, and Delete this page. Changing the birthday during the countdown moves the countdown to the new date.

**Database:** none. The page's time zone can now be changed from Page details, using the existing column and its validation.

**Why it matters:** one simple menu for everything an owner does, with the first page made in three steps. Guests see no change.

---

## [0.17.0-dev.2] - 2026-12-23 · Dev environment: own database and address · [PR #45](https://github.com/troinux-dev/birthdaywishes/pull/45)

**Dev only, not in production.** Dev is now a fully separate copy of Wish Well.

- **Own database:** a new Supabase project, `wishwell-dev` (eu-west-1), built from `supabase/schema.sql`. Accounts, pages and photos made on dev never touch production.
- **Own address:** https://wishwell-dev.vercel.app (its own Vercel project, deploying the `dev` branch). `NEXT_PUBLIC_APP_ENV=dev` turns on the “Dev” tag and `noindex`, and switches off old-address forwarding and subdomains.
- **Safety catch:** a Vercel build of any branch other than `main` refuses production's database.
- **Setup guide:** [docs/process/environments.md](docs/process/environments.md) lists the one-time Vercel, Supabase and Google settings.

**Database:** dev project only. Full schema plus the new v0.17.0 tables: `saved_birthdays`, `notification_prefs`, `page_alert_prefs`, `guest_reminders`, `reminder_log`, and the functions `remind_me` and `forget_me`. All with row-level security: people see only their own rows, and guests' reminder sign-ups are reachable only through the functions. Production's database is unchanged until v0.17.0 is released.

**Why it matters:** the new menu, Calendar and reminders can be tested end to end, including sign-up and database changes, with no risk to real pages.

---

## [0.17.0-dev.1] - 2026-12-23 · Dev branch and dev-only deploys · [PR #44](https://github.com/troinux-dev/birthdaywishes/pull/44)

**Dev only, not in production.** Sets up the `dev` branch so the v0.17.0 menu work can be built and tested without touching production.

- **`dev` branch**: feature branches merge into `dev`; `dev` merges into `main` in one release PR once approved. Process in [docs/process/branching-and-deploys.md](docs/process/branching-and-deploys.md).
- **Checks on dev**: the **Changelog** check now also runs on PRs into `dev` (versions `0.x.y-dev.N`).
- **Pre-releases**: merging into `dev` publishes a GitHub pre-release (never marked latest). The Release action refuses a `-dev` version on `main`.
- **Dev preview stays on dev**: on Vercel preview builds, share links, sign-in, email links and “Start your own Wish Well” use the preview's own address, not production. Old-address forwarding and birthday subdomains are off on previews.
- **Easy to tell apart**: a pink “Dev” tag on every page, and previews aren't indexed by search engines.

**Database:** none.

**Why it matters:** production keeps running v0.16.7 while the new menu, calendar and reminders are built and tested on dev.

---

## [0.16.7] - 2026-12-14 · Fix: full "Happy Birthday" on the celebration day · [PR #43](https://github.com/troinux-dev/birthdaywishes/pull/43)

### Fixed
- **On the celebration day, "Happy Birthday" showed only a few scattered letters** (e.g. "H", "aB", "p") on every theme and screen size. It was a CSS class-name collision introduced in v0.14.0: the admin chart container used the class `.ch` (`width: 100%; min-height: 220px`), the same class the celebration headline uses for each animated letter. Every letter was stretched to full width and 220 px tall, so they spread out and fell off screen.
- The admin chart classes are renamed to `.adm-chart` and `.adm-chart-tip`. The celebration headline is whole again; admin charts are unchanged.

### Added
- **Incident write-up:** [docs/incidents/2026-12-14-celebration-happy-birthday-broken.md](docs/incidents/2026-12-14-celebration-happy-birthday-broken.md) (cause, why it was missed, fix, prevention).
- **Celebration audit:** `scripts/celebration-audit.py` checks every letter of "Happy Birthday" plus the name, tagline and slideshow button across 53 themes × 7 screen sizes.

### Results
- Before: **371 of 371** celebration renders broken. After: **0 of 371**.

### Database
- None. No data was affected.

![Before and after](docs/images/v0.16.7/before-after.jpg)

## [0.16.6] - 2026-12-12 · Wish Well not-found page for every broken link · [PR #42](https://github.com/troinux-dev/birthdaywishes/pull/42)

### Fixed
- Only unknown birthday links (`/b/<link>`) showed the Wish Well not-found page. Any other wrong address (for example `/abc`, `/b`, `/b/<link>/extra`, `/privacy/nope`) showed the framework's plain "This page could not be found". **Every** unknown address now shows **"Couldn’t find this Wish Well page"**, with "Try the link again or" and the **Start your own Wish Well** button, and a proper 404 status.
- Mangled links that can't be decoded (for example `/b/%%%`, from a broken copy and paste) gave a server error (500). They now show the same not-found page.

### Changed
- The not-found page is one shared component (`NotFoundNotice`), used by birthday pages and the site-wide `not-found` page.

### Database
- None.

![Not-found page everywhere](docs/images/v0.16.6/not-found-everywhere.jpg)

## [0.16.5] - 2026-12-12 · Not-found wording: "Couldn't find this Wish Well page" · [PR #41](https://github.com/troinux-dev/birthdaywishes/pull/41)

### Changed
- Not-found page now reads **"Couldn’t find this Wish Well page"**, then "Try the link again or", with **Start your own Wish Well** as the only button. "Try the link again" is an underlined text link that reloads the page.

### Database
- None.

![Not-found page](docs/images/v0.16.5/not-found.jpg)

## [0.16.4] - 2026-12-12 · Not-found page: try again or start your own · [PR #40](https://github.com/troinux-dev/birthdaywishes/pull/40)

### Changed
- "We couldn't find this birthday" no longer shows an example link. It says the link may be mistyped or cut short and offers two buttons: **Try the link again** (reloads) and **Start your own Wish Well** (goes to the main site; app logo on larger screens, plain on phones). The "Couldn't load this page" error shows the same buttons.

### Database
- None.

![Not-found page](docs/images/v0.16.4/not-found.jpg)

## [0.16.3] - 2026-12-12 · "Start your own Wish Well" hides behind pop-ups · [PR #39](https://github.com/troinux-dev/birthdaywishes/pull/39)

### Fixed
- On phones, the **Start your own Wish Well** link showed on top of the "Wish sealed!" card and the share sheet. It's now hidden while any pop-up is open (leaving a wish, Wish sealed, Invite/share, More menu, Report, Customize) and comes back when it closes.

### Database
- None.

![Pop-ups on a phone](docs/images/v0.16.3/popups-phone.jpg)

## [0.16.2] - 2026-12-11 · Story QR code scans reliably · [PR #38](https://github.com/troinux-dev/birthdaywishes/pull/38)

### Fixed
- The QR code on the Instagram story picture was hard for phone cameras to read. Its address was right, but the code broke the QR standard: a 2-square margin, squares a fraction of a pixel wide with faint seams between them, and a small size. It's rebuilt to the standard:
  - **4-square quiet zone** (white margin).
  - **Whole-pixel squares**, drawn as merged runs, so there are no seams.
  - **Pure black on white**, and **640 px** wide (was 330).
- Shrink-and-blur test with zxing, the decoder family phone scanners use: the old code stopped reading at 1/5 size; the new one still reads at 1/8–1/9 size, and passes 16–21 of 24 hard cases (was 7).

### Database
- None.

![Before and after](docs/images/v0.16.2/story-qr-before-after.jpg)

## [0.16.1] - 2026-12-11 · Admin: page scrolls, metric cards pinned · [PR #37](https://github.com/troinux-dev/birthdaywishes/pull/37)

### Fixed
- The admin page couldn't scroll (the app blocks page scrolling for the fullscreen birthday pages), so long lists were cut off: **All pages** said 4 but showed 1. The admin page now scrolls on its own.

### Changed
- **Pinned metric cards:** the header, tabs, time range and metric cards stay at the top while charts and tables scroll underneath.
  - Overview pins all seven cards in one row: pages created, accounts, wishes, open reports, live countdowns, live celebrations, memories.
  - Accounts and Finance pin their own four cards.
- **Phones:** the cards become one swipeable row, and the header is one line with Sign out, so the pinned strip stays short.

### Database
- None.

![Admin scrolls with pinned metrics](docs/images/v0.16.1/admin-scroll.jpg)

## [0.16.0] - 2026-12-11 · Admin: every account and every page · [PR #36](https://github.com/troinux-dev/birthdaywishes/pull/36)

### Added
- **Accounts tab** in the admin dashboard: every account, newest first, each showing all of its pages (phase, theme, wishes, images, videos, open reports).
  - Each account shows its plan (Free or Paid), Admin, Not verified, Google or Email sign-in, joined date, last seen, and number of pages.
  - Find an account by its `ac_…` code or one of its `pg_…` page codes; filter All, Free or Paid; collapse or expand all.
  - Totals: accounts (free and paid), pages and live pages, accounts with pages, verified accounts.
  - Pages whose owner was deleted are grouped under "Pages without an account".

### Changed
- **Overview → All pages** now lists every page, whatever the time range, with its account code. The time range still drives the totals and charts.

### Privacy
- Unchanged: accounts and pages are one-way codes. No emails, names, links or photos.

### Database
- New `admin_accounts()` (admin only); `admin_analytics()` returns every page with its account code. Applied live as `v0160_admin_accounts`.

![Accounts tab](docs/images/v0.16.0/accounts.jpg)
![Accounts on a phone](docs/images/v0.16.0/accounts-phone.jpg)

## [0.15.3] - 2026-12-11 · Shorter invite message that fits a WhatsApp status · [PR #35](https://github.com/troinux-dev/birthdaywishes/pull/35)

### Changed
- The invite message is shorter so it fits a **WhatsApp status** (under 10 lines and under 700 characters):
  > Hello, I trust you are keeping well! 🎉
  > We’ll soon be celebrating Amara’s birthday 🎊🎁 and we’d love you to be part of it!
  > Please add your birthday wish here 🔗
  > Shhh… Amara hasn’t seen this yet, it’s a surprise! 🤫🥳
  >
  > *link*

  That's 6 lines and about 260 characters. Even a 60-letter name with a long link stays at 6 lines and 401 characters. The celebration and memories versions are shorter still.
- The share sheet shows a counter under the message ("Fits a WhatsApp status · 258/700 characters · 6/9 lines") and warns if an edit makes it too long.

### Database
- None.

![Shorter invite on a phone](docs/images/v0.15.3/short-invite-phone.jpg)

## [0.15.2] - 2026-12-11 · Instagram story: QR code instead of a link · [PR #34](https://github.com/troinux-dev/birthdaywishes/pull/34)

### Changed
- The **Instagram story** picture now carries a **QR code** of the page link ("Scan to add your wish" or "Scan to open the page"), so there's no link sticker to add. Friends scan it to open the page.
- The share sheet's Instagram option says "Story picture with a QR code" and no longer copies the link.
- Balloons moved below the QR card so it stays clear.

### Database
- None. Adds the `qrcode` package.

![Story pictures with QR codes](docs/images/v0.15.2/story-qr.jpg)

## [0.15.1] - 2026-12-11 · Start your own Wish Well: app logo, quiet link on phones · [PR #33](https://github.com/troinux-dev/birthdaywishes/pull/33)

### Changed
- **Start your own Wish Well** shows the Wish Well logo instead of ✨ on larger screens.
- On phones it's a small underlined text link with no logo, so it doesn't compete with the page.

### Fixed
- On some themes the button text was cream on cream; it now always uses its own colours and font.

### Database
- None.

![Start your own Wish Well](docs/images/v0.15.1/start-own.jpg)

## [0.15.0] - 2026-12-11 · Invite friends: share template, WhatsApp, Facebook, Instagram story · [PR #32](https://github.com/troinux-dev/birthdaywishes/pull/32)

### Added
- **Invite message template.** Every share button uses one message with the birthday person's name and the page link, ready to send:
  > Hello, I trust you are keeping well! 🎉 · We’ll soon be celebrating Amara’s birthday 🎊🎁🎉, and we’d love for you to be part of it! · Please add your birthday wishes using the link below. 🔗 · Shhh… Amara hasn’t seen this yet, it will be revealed as a surprise! 🤫🥳 · 🎉🎁🎉🎁🎉🎁🎉 · *link*

  On the celebration day and in Memories the wording changes to match. The message can be edited before sending.
- **Share sheet** with: **Share…** (the phone's own menu: WhatsApp status, Facebook, Instagram and more), **WhatsApp** (opens with the message filled in), **Facebook** (shares the link and copies the message to paste), **Instagram story** (a 1080×1920 story picture in the page's theme, with the link copied for a Link sticker), **Copy message**.
- Where: the new **Invite** button on every page's bottom bar, **Invite others to wish** after sealing a wish, **Share** on the dashboard, and **Share** in Customize.
- **✨ Start your own Wish Well:** a small button on the countdown and celebration pages that takes visitors to the main site to make their own page. Owners don't see it.
- New `/b/<link>/story-image` picture for stories.

### Why it matters
- Inviting people is how a page fills up with wishes. One tap gives a warm, ready-made message with the right link.
- Visitors who like it can start their own page straight away.

### Database
- None.

![Share sheet](docs/images/v0.15.0/share-sheet.jpg)
![Phone and story picture](docs/images/v0.15.0/phone-and-story.jpg)
![Story pictures](docs/images/v0.15.0/story-pictures.jpg)

## [0.14.0] - 2026-12-11 · Admin dashboard: reports, analytics and finance · [PR #31](https://github.com/troinux-dev/birthdaywishes/pull/31)

### Added
- **Report this page.** Anyone with a page link can report it from the page's **More** menu (···): wrong details, inappropriate content, privacy, or something else, with an optional note and email. Spam brake: one report per browser per page per day, at most 20 open reports per page.
- **Admin dashboard** at `/admin` with three tabs:
  - **Overview:** pages created, accounts (free and paid), wishes, open reports; live countdowns, live celebrations and memories; pages per day, week or month; accounts over time; a privacy table of pages with images and videos counted separately.
  - **Finance:** pages and accounts by plan (paid vs free), paying accounts (most pages first), pages by plan with a filter. Revenue shows "Subscriptions coming later" until subscriptions launch.
  - **Reported pages:** the queue. Open & edit, Hide page (with a note to the owner), Dismiss, Delete, and for review requests Make visible again or Keep hidden.
  - Time range: 30 days, 90 days, 12 months, all time. Charts have hover/tap tooltips.
- **Owners stay in charge.** Hidden pages show on the owner's dashboard with the reason and admin note, plus **I've fixed it: ask for review**. Owners get a message when a page is hidden, made visible again, kept hidden or removed.
- **Plans.** Every account is Free until its owner switches to Paid (subscriptions to be designed later).

### Changed
- **Admins no longer see everyone's pages.** Their dashboard shows only their own pages, like everyone else, plus a link to Admin with the number of pages to review. Admins can open and change a page only while it has an open report or a review request. This is enforced by the database.
- Privacy Policy: explains what a report stores.

### Privacy
- Analytics and Finance show one-way codes (`pg_…`, `ac_…`) only. No names, links, emails or photos, and the rows can't be opened.
- Visitors of a hidden page see "This page isn't available right now"; its wishes and media can't be read and no new wishes can be added.

### Database
- New: `page_reports` (no API access; only through functions), `account_plans` (owners can read their own; only the database sets Paid), `owner_notices`; `birthdays.moderation`, `moderation_reason`, `moderation_note`, `review_requested_at`.
- New functions: `report_page`, `admin_reports`, `moderate_page`, `request_review`, `dismiss_notice`, `admin_analytics`, `admin_finance`, `admin_on`, `birthday_public`.
- Changed: `can_manage_birthday`, birthday policies, `birthdays_owner_guard` (owner and moderation fields can't be changed from the app), `get_birthday_page` (hidden pages), wishes and media read policies.
- Applied live as `v0140_moderation_analytics_finance`.

### Why it matters
- Page owners' content stays private to them; admins only step in when someone asks.
- The admin gets real usage numbers without seeing anyone's personal details, and a Finance view ready for subscriptions.

![Admin overview](docs/images/v0.14.0/admin-overview.jpg)
![Finance](docs/images/v0.14.0/admin-finance.jpg)
![Reported pages](docs/images/v0.14.0/admin-reports.jpg)
![Report this page](docs/images/v0.14.0/report-sheet.jpg)
![Owner notice](docs/images/v0.14.0/owner-notice.jpg)
![On a phone](docs/images/v0.14.0/phone.jpg)

## [0.13.1] - 2026-12-11 · New users can create pages again · [PR #30](https://github.com/troinux-dev/birthdaywishes/pull/30)

### Fixed
- Creating a page as a new signed-in user failed with `permission denied for function slug_code`. The link maker (`birthdays_set_slug` trigger) ran with the user's permissions, and v0.13.0 had blocked users from calling `slug_code` directly.
- The link maker's duplicate check could only see the user's own pages (row-level security), so it could miss a clash with another account's link. It now checks every page.

### Database
- `birthdays_set_slug()` is now `security definer` with `search_path = public`. Execute stays revoked from `public`, `anon` and `authenticated`, so only the trigger can run it. Applied live as `v0131_slug_trigger_definer`.

### Why it matters
- Sign-up is the way in for new people. Every new account was blocked at its first page.

![Slug fix](docs/images/v0.13.1-slug-fix.png)

## [0.13.0] - 2026-12-11 · Unique page links with a yearly pattern · [PR #29](https://github.com/troinux-dev/birthdaywishes/pull/29)

![New page form showing the link 20261225-amara-k7q2z9](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.13.0/slug-preview.jpg)

**Changed**
- **New birthday page links look like `20261225-amara-k7q2z9`:**
  - the date is **this year's celebration day**, so each year's page gets a fresh link with the same pattern;
  - then the first name;
  - then a **6-character code** that makes every link unique and hard to guess.
- Links no longer show the person's birth year.
- Existing links (like `20151210justin`) keep working, and a page's link never changes after it's created.
- The new-page form previews the link as you type, and notes that the code is added when the page is created.

**Database** (`v0130_new_slugs`, applied live before merge):
- The slug check accepts both the old and new formats.
- New `slug_code()` makes codes from an alphabet with no look-alike characters (no 0/o or 1/l/i).
- `birthdays_set_slug()` builds `<celebration date>-<name>-<code>` and retries if a code is ever taken.

**Why it matters:** links can't clash as more people make pages for people with the same name and birthday. Strangers can't guess them, and they don't reveal anyone's full date of birth.

---

## [0.12.6] - 2026-12-11 · Main address: wishwellhq.vercel.app · [PR #28](https://github.com/troinux-dev/birthdaywishes/pull/28)

**Changed**
- **The main address is now https://wishwellhq.vercel.app**, set in `NEXT_PUBLIC_SITE_DOMAIN`:
  - the old birthdaywishes-tan.vercel.app address forwards there, keeping the page;
  - sign-in, verification, Google and share links use it;
  - Google's sign-in screen shows it.
- The main address is now its own setting, separate from birthday subdomains (`NEXT_PUBLIC_ROOT_DOMAIN`, which needs wildcard DNS). So a `.vercel.app` address works now, and switching to **wishwellhq.co** later is one line.
- Vercel preview addresses are not forwarded, so PR previews keep working.

**Database:** none.

**Why it matters:** visitors, links and Google's sign-in all point to the Wish Well address, with no code change needed for the move to wishwellhq.co.

---

## [0.12.5] - 2026-12-11 · One setting for the main domain · [PR #27](https://github.com/troinux-dev/birthdaywishes/pull/27)

**Added**
- **The main domain is now one setting.** Set `NEXT_PUBLIC_ROOT_DOMAIN` in `.env.production`, and:
  - visits to the old addresses in `NEXT_PUBLIC_OLD_HOSTS` (already `birthdaywishes-tan.vercel.app`) forward to the same page on the main domain, so Google's sign-in screen shows the main domain;
  - verification, password-reset and Google links come back to the main domain;
  - share images and links use it, and birthday links become `<slug>.<domain>`.
- Until it's set, nothing changes: the app keeps using whatever address it's opened on.
- The addresses all live in one place, `lib/site.ts`.

**Database:** none.

**Why it matters:** moving to Hostinger and your own domain is a one-line settings change, and Google will show your domain instead of the Vercel address.

---

## [0.12.4] - 2026-12-11 · Google sign-in without the Supabase address · [PR #26](https://github.com/troinux-dev/birthdaywishes/pull/26)

![The sign-in card with Google's own Continue with Google button](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.12.4/google-popup-button.jpg)

**Changed**
- **Continue with Google now uses Google's own sign-in popup**, which runs on this site's address. The Google screen no longer says "continue to viwuuyrcbmnqbzfysjgq.supabase.co". It shows the site's address, or **Wish Well** once the brand is verified.
- Google hands the app an ID token, and Supabase checks it with a one-time code (nonce) before signing the person in. Accounts are unchanged, so the same Gmail is still the same account.
- If Google's script can't load (blocked or offline), the button falls back to the previous redirect sign-in.
- The Client ID (a public value) is in `.env.production` as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, so it moves with the app to any host.

**Database:** none.

**Why it matters:** people see a familiar Google popup tied to the site they're on, not an unfamiliar Supabase address. That builds trust at sign-up.

---

## [0.12.3] - 2026-12-11 · The logo launches on load · [PR #25](https://github.com/troinux-dev/birthdaywishes/pull/25)

![The Wish Well star spins up, blasts off like a rocket, then falls back into the well](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.12.3/logo-launch.gif)

**Added**
- **Logo animation**, which plays once when the sign-in and legal pages load:
  - the star spins up two turns, crouches and blasts off out of the top of the tile, with a gold exhaust trail;
  - it then falls back into the well, which ripples, and the falling lines return.
- The logo is now drawn in code (`components/LogoMark.tsx`), so it stays sharp at any size and needs no image download.
- People who turn on "reduce motion" on their device see the still logo.

**Database:** none.

**Why it matters:** the brand moment shows the idea behind Wish Well, a wish that flies up and lands in the well, in under three seconds.

---

## [0.12.2] - 2026-12-11 · Branded sign-in, email tucked away · [PR #24](https://github.com/troinux-dev/birthdaywishes/pull/24)

![Wish Well sign-in on desktop and phone: Google first, email behind "Continue with email"](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.12.2/branded-sign-in.jpg)

**Changed**
- **Sign-in and sign-up carry the Wish Well brand:**
  - a black page with soft purple, gold and blue glows;
  - the logo, and "Make someone's **whole day.**" with a purple-to-blue gradient;
  - three short points about what the app does;
  - a dark card with a purple main button.
- The new-password screen uses the same layout.
- **The email fields are hidden** until you tap **Continue with email**. The first view is just "Continue with Google", "Continue with email" and a "New here? / Already have an account?" switch, which saves space, especially on phones.
  - If Google is turned off in Supabase, the email form shows straight away.
  - "Verify your email first" also opens it.
- The fine print reads "By continuing, you agree to the Terms and Privacy Policy" under the buttons. This covers Google sign-ups too, which helps with Google verification.
- The "Check your inbox" picture is redrawn in brand colours, and the editor's sign-in panel uses the same buttons.

**Database:** none.

**Why it matters:** the first screen people see now looks like Wish Well and asks for one tap instead of a form. Email is still one tap away.

---

## [0.12.1] - 2026-12-11 · Remove the personal contact email · [PR #23](https://github.com/troinux-dev/birthdaywishes/pull/23)

![Privacy page footer without a personal email](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.12.1/privacy-contact.jpg)

**Fixed**
- The Privacy and Terms pages no longer show a personal email address. `NEXT_PUBLIC_CONTACT_EMAIL` is empty, so the pages show a note that a Wish Well contact address is coming soon.
- The privacy copy says "contact us" instead of "email us".

**Database:** none.

**Why it matters:** a personal address shouldn't be published. The setting is ready for a brand mailbox (for example `hello@<domain>`) once one exists.

---

## [0.12.0] - 2026-12-11 · Wish Well: new name, logo, privacy and terms · [PR #22](https://github.com/troinux-dev/birthdaywishes/pull/22)

![Wish Well: home page on desktop and phone, the privacy policy, and the new share image](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.12.0/wish-well.jpg)

**Added**
- **New name: Wish Well.** Guests drop wishes in, they stay sealed, and they come out on the big day.
  - Tagline: *Make someone's whole day.*
  - Browser tab titles read "… · Wish Well".
  - The name, tagline and contact live in one place: `lib/brand.ts`.
- **New logo:** a star falling into a well, drawn as a line mark on black. The star is gold, the well purple and the ripple blue.
  - It's used as the browser-tab icon (`app/icon.svg`), the iPhone home-screen icon and the home page header.
  - The files are in `public/brand/`, including the 120 px square for Google's Branding page.
- **New share image** for the home page (Wish Well on black). Birthday pages keep their own themed share images.
- **Privacy Policy** (`/privacy`) and **Terms of Use** (`/terms`) in plain language:
  - linked from the home footer, and from sign-up ("By creating an account you agree to…");
  - the contact email comes from `NEXT_PUBLIC_CONTACT_EMAIL`.
- Share links use the address the app is served from, so they keep working after the move to Hostinger.
- The verification email template is renamed, with the logo loaded from the app's own address.

**Database:** none.

**Why it matters:**
- The app now has a distinct, memorable brand that matches what it does.
- Google's brand verification needs a privacy policy, terms and a logo. Once verified on your own domain, the Google sign-in screen will say "Wish Well" instead of the Supabase address.

---

## [0.11.0] - 2026-12-11 · Accounts: sign up, verify, own your pages · [PR #21](https://github.com/troinux-dev/birthdaywishes/pull/21)

![Create account with Google or email, check your inbox, and your own pages (desktop and phone)](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.11.0/accounts.jpg)

**Added**
- **Anyone can create an account:**
  - with name, email and password, followed by a verification email;
  - or with **Continue with Google**, which needs no second email because Google has already verified the address.
- **Check your inbox** screen: shows where the link went, an **Open Gmail** shortcut for Gmail addresses, a resend button with a 60-second wait, and a "Can't find it?" tip.
- **Signing in before verifying** shows "Verify your email first" and a resend button. Wrong passwords and email rate limits get plain-language messages. An email that already has an account is sent to Sign in.
- **Your own pages:**
  - Each person sees and manages only the pages they made: create, edit, theme, photos, videos and wishes.
  - Owners can read their page's sealed wishes, as admins can.
  - Each account can have up to 25 pages.
  - On someone else's page, the editor says it belongs to someone else and offers "Make your own birthday page".
- **Admins** keep access to every page:
  - a **My pages / All pages** switch;
  - each page shows its **owner**.
- Account chip with email, sign-in method and Sign out. "Email verified. Welcome!" banner after the link.
- **Works on any host (Vercel today, Hostinger next):**
  - The Google button turns itself on or off from the Supabase settings when the app loads. `NEXT_PUBLIC_ENABLE_GOOGLE_AUTH` is gone.
  - Verification and Google links return to whatever address the app runs on.
- A branded verification email template in `supabase/templates/confirm-signup.html`.

**Database** (`v0110_accounts`, applied live before merge):
- `birthdays.owner_id`: existing pages now belong to the admin.
- A trigger sets the owner to the creator. Only admins can reassign a page.
- Row-level security on birthdays, wishes, media and storage: owner OR admin.
- New functions:
  - `can_manage_birthday()`;
  - `birthday_owners()`, for admins only.
- `get_birthday_page()` never returns the owner.

**Why it matters:** Birthday Wishes is no longer admin-only. Anyone can make pages for the people they love, with a verified email or Google. The database (not just the screens) makes sure nobody can change a page that isn't theirs. Guests still leave wishes with no account, and nothing is tied to the hosting provider.

---

## [0.10.4] - 2026-12-11 · Bunting set C: Little ones & Girls (20 themes) · [PR #20](https://github.com/troinux-dev/birthdaywishes/pull/20)

![Set C with bunting: Baby's First, Teddy Bear Picnic, Fairy Garden, Unicorn, Ballet, Mermaid (TV and phone)](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.4/bunting-set-c.jpg)

**Added**
- **Theme bunting on 6 more themes:**
  - Little ones: Baby's First (soft blue, pink, butter and periwinkle), Teddy Bear Picnic (berry, leaf, honey, teddy brown);
  - Girls: Enchanted Fairy Garden (pink, lilac, fairy-light gold), Unicorn & Rainbows (pastel rainbow plus orchid), Ballet & Tutus (blush to rose, with white), Under the Sea (aqua, shell pink, ocean blue, violet).
- **20 of 44 themes now have bunting**, the target for this rollout:
  - Rosé & Gold (pilot);
  - Set A: Ladies and Milestones;
  - Set B: Gentlemen;
  - Set C: Little ones and Girls.
- Still to come: Pop Star, Superheroes, Dinosaurs, Space, Pirates, Safari, Farm and Camping. Thirteen themes keep their signature top decoration (Disco's tinsel, Gaming's pixels, the circus tent, and others).

**Database:** none.

**Why it matters:** half the library, across every audience from first birthdays to golden jubilees, now has the festive flag bunting in its own colours. It was rolled out in small, checked sets, each live and reversible on its own.

---

## [0.10.3] - 2026-12-11 · Bunting set B: Gentlemen · [PR #19](https://github.com/troinux-dev/birthdaywishes/pull/19)

![Set B with bunting: Whiskey Lounge, Braai, Sports Bar, Havana, Winelands, Golf (TV and phone)](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.3/bunting-set-b.jpg)

**Added**
- **Theme bunting on 6 Gentlemen themes:**
  - Whiskey & Cigars Lounge (amber, gold and cream on dark wood);
  - Backyard Braai (flame, lawn and string-light yellow);
  - Sports Bar / Watch Party, in the page's own **team colours**;
  - Vintage Havana (coral, teal, sun);
  - Winelands Vineyard (wine, plum, vine green);
  - Golf Club Classic (white, flag red, cream).
- 14 of 44 themes now have bunting.

**Database:** none.

**Why it matters:** gentlemen's parties now get the same festive welcome, and for Sports Bar the bunting follows the team the admin picked.

---

## [0.10.2] - 2026-12-11 · Bunting set A: Ladies & Milestones · [PR #18](https://github.com/troinux-dev/birthdaywishes/pull/18)

![Set A with bunting: Garden Tea, Boho Picnic, Spa, Luau, Golden Jubilee, Generations, Shweshwe (TV and phone)](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.2/bunting-set-a.jpg)

**Added**
- **Theme bunting on 7 more themes**, each in its own colours:
  - Ladies: Garden Tea Party (pastel florals), Boho Chic Picnic (terracotta and olive), Spa & Wellness (sage and sand), Tropical Luau (hibiscus, mango, ocean);
  - Milestones & elders: Golden Jubilee (golds), Generations (rose and sage), Shweshwe Heritage (beadwork red, yellow and white).
- 8 of 44 themes now have bunting.
- Hand-picked flag colours for Boho, Spa and Golden Jubilee, so the flags stand out from their pale backgrounds.

**Database:** none.

**Why it matters:** the second set after the Rosé & Gold pilot. The celebration-style themes for women and for big family milestones now have the festive flag bunting.

---

## [0.10.1] - 2026-12-11 · Bunting pilot: Rosé & Gold Glamour · [PR #17](https://github.com/troinux-dev/birthdaywishes/pull/17)

![Rosé & Gold Glamour with theme bunting: celebration and countdown, TV and phone](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.1/rose-gold-bunting.jpg)

**Added**
- **Theme bunting, piloted on Rosé & Gold Glamour.** The three swaying flag strands from the Classic themes, in gold, deep rose, pink and ivory. They replace the static band on the celebration and countdown pages; the slideshow stays clean, as with the Classic themes.
- **Rollout in batches.** Bunting is switched on per theme or per group in `scripts/themes/data.py` (`BUNTING_PILOT`, `BUNTING_GROUPS`). Themes whose band is their signature keep it: Disco, Roaring Twenties, Black-Tie, Gaming, Construction, Race Car, Paris, Winter, Carnival, Movie Night, Art & Slime, Street Art and Neon Glow.
- Flag colours come from each theme's palette, leaving out colours too close to its background; they can be set by hand (as for Rosé & Gold). The picker previews show the bunting too.

**Database:** none.

**Why it matters:** bunting is the most "party" part of the page. Trying it on one theme first lets us check it on a live page before rolling it out group by group.

---

## [0.10.0] - 2026-12-11 · Theme library: 44 party themes · [PR #16](https://github.com/troinux-dev/birthdaywishes/pull/16)

![All 44 themes, as built, on the celebration page](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.0/1-all-themes-tv-part1.jpg)
![All 44 themes, as built (continued)](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.0/2-all-themes-tv-part2.jpg)

<sub>The built app: every theme on the same celebration page (TV / desktop). Phone views: [part 1](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.0/3-all-themes-phone-part1.jpg) · [part 2](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/screenshots/v0.10.0/4-all-themes-phone-part2.jpg). Designs: v0.9.5.</sub>

**Added**
- **44 party themes in 9 groups**, matching the v0.9.5 designs:
  - Classic, Ladies, Gentlemen, Milestones & elders, Teens, Boys, Girls, Kids (mixed groups) and Little ones;
  - each theme has its own colours, lettering, top decoration, illustrations, countdown tiles, confetti, slideshow and share image.
- **Theme dropdown with a live preview** on Create birthday and in Customize → 03 Theme:
  - search, groups, and a Live badge on the current theme;
  - hovering or using the arrow keys previews a theme on a TV or a phone, with a Countdown / Celebration toggle;
  - **Use this theme** makes it live, and **Keep …** cancels;
  - on a phone, the list opens as a bottom sheet.
- **A theme changes only the look.** Switching writes only the theme: the name, dates, countdown, tagline, photos, wishes and link are never touched. The preview always shows the page's own details.
- **Live switching.** Screens that already have the page open change theme straight away, with no reload.
- **Balloons match the theme**, in colour and finish (metallic, pastel, neon, comic outline or matte), photo balloons included.
- **Suggested taglines.** Each theme offers one, applied only if the admin taps **Use this tagline** (with Undo).
- **Sports Bar team colours.** One default set per category (Boys, Girls, Ladies, Gentlemen) or any two custom colours. No club logos.
- **New pages open the theme picker straight away.** There is no default theme; Create page waits for a choice.
- **Themes lock in Memories.** The picker shows "Themes are locked in Memories"; photos and wishes can still be edited.

**Changed**
- Theme fonts are self-hosted, and a page loads only its own theme's fonts.
- Theme data, decorations and fonts are generated from one source, `scripts/themes/` (`npm run themes`).
- The admin panel and dock keep the app's own look on every theme.

**Database:** migration `v0100_theme_library` (applied live, also in `supabase/schema.sql`):
- `birthdays_theme_check` now allows the 44 theme ids;
- new `birthdays.theme_options jsonb` column for the team colours, validated as two hex colours;
- trigger `birthdays_theme_lock` rejects any theme change once a page reaches Memories, even outside the app.

**Why it matters:** every party gets a page that looks like that party, from a whisky lounge for a 40th to a dinosaur dig for a 7-year-old or a golden jubilee for a 70th. Admins can change their mind right up to the day, with no risk to anything guests have written or uploaded.

---

## [0.9.5] - 2026-12-11 · Theme library design: 44 themes · [PR #15](https://github.com/troinux-dev/birthdaywishes/pull/15)

**Added**
- **Design for the v0.10.0 theme library.** There are 44 party themes in 9 groups, chosen from a dropdown with a live preview. A theme changes only the look of a page: the name, dates, tagline, photos, wishes and link never change. Every theme has balloons in its own colours and finish. This release adds the designs only; the build ships in v0.10.0.
- Theme images in `docs/design/v0.10.0/`: all 44 themes on one page, one board per group, and the phone picker.
- Links: the [design doc](https://claude.ai/artifact/76mmjNKXkjhfskEemN9nFH) and the [design canvas](https://claude.ai/artifact/CngBaxwF6jjTszhqTP9MYd) (Theme library page, with an interactive picker).

**All 44 themes, as they will appear in the dropdown**

| Group | Themes |
|---|---|
| Classic (3) | Midnight Gold, Sky Sprint, Sunset Pop |
| Ladies (7) | Garden Tea Party, Boho Chic Picnic, Rosé & Gold Glamour, Spa & Wellness Retreat, Retro Disco Night, Roaring Twenties, Tropical Luau |
| Gentlemen (7) | Whiskey & Cigars Lounge, Black-Tie Casino, Backyard Braai & Craft Beer, Sports Bar / Watch Party, Vintage Havana, Winelands Vineyard, Golf Club Classic |
| Milestones & elders (3) | Golden Jubilee, Generations, Shweshwe Heritage |
| Teens (2) | Neon Glow Party, Street Art & Skate |
| Boys (7) | Superheroes, Dinosaur Adventure, Outer Space & Astronauts, Gaming / Level Up, Construction Zone, Pirates & Treasure, Race Car Grand Prix |
| Girls (7) | Enchanted Fairy Garden, Under the Sea / Mermaid, Parisian Café, Pop Star / Karaoke Night, Unicorn & Rainbows, Ballet & Tutus, Winter Wonderland |
| Kids · mixed groups (6) | Safari / Jungle Animals, Carnival / Circus, Movie Night Under the Stars, Art & Slime Studio, Farm Friends, Camping Adventure |
| Little ones · first birthdays (2) | Baby’s First, Teddy Bear Picnic |

![All 44 themes on the same page: only the look changes](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/0-all-44-themes.jpg)

<sub>Every tile is the same page (Amara Nkosi, turning 31, with her own tagline), shown in each of the 44 themes.</sub>

**By group:** [Ladies](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/1-ladies.jpg) · [Gentlemen](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/2-gentlemen.jpg) · [Milestones, teens & little ones](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/3-milestones-teens-little-ones.jpg) · [Boys](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/4-boys.jpg) · [Girls](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/5-girls.jpg) · [Kids + Classic](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/6-kids.jpg) · [Phone picker](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/7-picker-phone.jpg) · [User story](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/8-user-story.jpg)

![Ladies](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/1-ladies.jpg)
![Gentlemen](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/2-gentlemen.jpg)
![Milestones & elders, Teens, Little ones](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/3-milestones-teens-little-ones.jpg)
![Boys](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/4-boys.jpg)
![Girls](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/5-girls.jpg)
![Kids, mixed groups, and the Classic themes](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.10.0/6-kids.jpg)

**Database:** none.

**Why it matters:** everyone can see the whole theme library, all 44 themes, before any code is written, and comment on names, colours and balloons while changes are still cheap.

---

## [0.9.4] - 2026-12-11 · Changelog summary table & changelog check · [PR #14](https://github.com/troinux-dev/birthdaywishes/pull/14)

**Added**
- A **Summary** table at the top of this changelog lists every version, newest first, with its release, its PR and a one-line summary.
- A **Changelog** check on every PR (`.github/workflows/pr-changelog.yml`, logic in `scripts/check-changelog.sh`). It fails unless all of these are true:
  1. the `package.json` version is higher than the version on `main`;
  2. this file has a `## [X.Y.Z]` entry for it, linking the PR;
  3. the Summary table has a row for it, linking the PR.
- The PR template's Version checklist includes the summary row.

**Database:** none.

**Why it matters:** anyone can see what shipped, and when, at a glance. No PR can merge without being versioned and documented.

---

## [0.9.3] - 2026-12-11 · Visuals required on every PR · [PR #13](https://github.com/troinux-dev/birthdaywishes/pull/13)

**Added**
- **Visuals rule for pull requests.** The PR template has a required **Visuals** section:
  - for UI work, the design artboards from the design canvas, exported to `docs/design/vX.Y.Z/`, plus screenshots of the built screens;
  - when there's no UI, an end-to-end diagram as a Mermaid block.
- **PR visuals check** (`.github/workflows/pr-visuals.yml`). It fails any PR whose description has no embedded image or Mermaid diagram. It reads the description as data only and needs no permissions.
- **Design exports for v0.9.0** in `docs/design/v0.9.0/`: the user story, desktop countdown, phone screens, admin and lifecycle. They're linked from the v0.9.0 entry, embedded in PR #10, and in its release notes.
- README: "How a change reaches production", with a diagram of the PR → checks → merge → deploy → release flow.

**Changed**
- PRs #11 and #12 now include the release-flow diagram in their descriptions.

**Database:** none.

**Why it matters:** reviewers see what a change looks like, or how it flows, before they approve it. The check makes that a rule rather than a habit, and the design history now lives in the repository next to the code.

---

## [0.9.2] - 2026-12-11 · Screenshots in the changelog & synced release notes · [PR #12](https://github.com/troinux-dev/birthdaywishes/pull/12)

**Changed**
- The v0.9.0 entry now includes phone screenshots of the countdown, the sealed wish, the last-day clock and Memories (`docs/images/v0.9.0-countdown-phones.jpg`). PR #10 shows them too.
- The Release action keeps release pages in step with this changelog. If an entry is edited after its release, the next backfill run (or the next release) refreshes that release's notes. Previously, existing releases were skipped.

**Database:** none.

**Why it matters:** a picture of the new phases explains them faster than words. The release pages always match the changelog, including anything added later.

---

## [0.9.1] - 2026-12-11 · Automatic releases · [PR #11](https://github.com/troinux-dev/birthdaywishes/pull/11)

**Added**
- **Release GitHub Action** (`.github/workflows/release.yml`). When a PR merges to `main`, it reads the version from `package.json`, tags the merge commit as `vX.Y.Z` and publishes a GitHub Release. The release notes are that version's entry in this changelog.
  - It runs only when `package.json` changes, and it skips versions that are already released.
  - It fails with a clear message if the changelog entry is missing.
  - **Run workflow → backfill** releases every older version in this changelog at its own merge commit. This replaces the one-off `release-history.sh` script.
- `scripts/release.sh` holds the logic, so it can also be run locally (`DRY_RUN=1` previews).

**Database:** none.

**Why it matters:** every version gets a tag and a release page without anyone remembering to make one. The release always matches the changelog and points at exactly the code that went live.

---

## [0.9.0] - 2026-12-11 · Countdown, sealed wishes & memories · [PR #10](https://github.com/troinux-dev/birthdaywishes/pull/10)

![v0.9.0 on a phone: countdown, wish sealed, last-day clock (Sky Sprint), Memories celebrate page, Memories slideshow](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/images/v0.9.0-countdown-phones.jpg)

<sub>On a phone, left to right: the **countdown**, the **Wish sealed!** confirmation, the **last-day clock** (Sky Sprint theme), the **Memories** celebrate page and the **Memories** slideshow with reactions.</sub>

**Design:** [user story](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.9.0/0-user-story.jpg) · [desktop countdown](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.9.0/1-countdown-desktop.jpg) · [phone screens](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.9.0/2-phone-screens.jpg) · [admin](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.9.0/3-admin.jpg) · [lifecycle](https://raw.githubusercontent.com/troinux-dev/birthdaywishes/main/docs/design/v0.9.0/4-lifecycle.jpg)

**Added**
- **Countdown pages.** Set up a page in the same way: name, surname, birthdate. Before the celebration day, the link opens a countdown instead of the party:
  - the person's name and the age they're turning;
  - days, hours and minutes left, which becomes a live hh:mm:ss clock on the last day;
  - the admin's photos in the balloons;
  - a **Leave a wish** button.
- **Sealed wishes.** Wishes sent during the countdown stay hidden from everyone except admins until the day. The guest gets a "Wish sealed!" confirmation showing their own wish and a share button. The countdown shows how many wishes are sealed.
- **Reveal.** At midnight on the celebration day, the countdown is replaced by the usual celebrate page, slideshow and Add a wish. A page that's open at that moment switches by itself and fires the confetti.
- **Memories.** 48 hours after the reveal, wishes close and the page is marked as Memories:
  - visitors can still view and react to everything, but can't add wishes;
  - admins can still edit photos, videos and wishes.
- **Time zone.** Each page counts down to midnight in the time zone of the admin who created it. The time zone is detected from their browser and shown in Customize.
- **Customize → 02 Countdown & reveal.** The celebration day (defaults to the next birthday; editable), the page's current status, and a **Preview the reveal** toggle so admins can check the celebration page before the day.
- **Dashboard badges.** Each page shows Collecting, Celebrating or Memories, with time left. Pages are sorted: celebrating now, then the soonest countdowns, then memories.
- Link previews and share titles match the phase. During the countdown: "Leave a birthday wish for Amara 🎂" and "13 days to go".

**Database:** migration `v090_countdown_celebration_memories`:
- `birthdays` gains `timezone` and `celebrate_on`. Existing pages are backfilled to this year's birthday, or the next one if it has passed.
- The rules use the server clock, so a visitor can't change the outcome by changing their device clock:
  - guests can read wishes only once the page is revealed;
  - guests can add wishes only until it closes;
  - reactions work only after the reveal.
- New `get_birthday_page(slug)` returns the page, its phase, its reveal and close times, the server time and the wish count.

**Why it matters:** you can share the link weeks ahead. Everyone's wishes arrive as one surprise on the day, the page doesn't spoil itself, and after the party it becomes a keepsake that stays tidy.

---

## [0.8.1] - 2026-12-11 · Versioning & changelog · [PR #9](https://github.com/troinux-dev/birthdaywishes/pull/9)

**Changed**
- Added this changelog. Every merged PR now has a version, a git tag and a GitHub Release, from `v0.0.0` to here.
- `package.json` carries the current version. The Customize panel footer shows it (for example, "Version 0.8.1"), so you can see which release is live.
- Added a pull request template, so every future PR includes its version bump and a changelog entry.
- The README now opens with a screenshot of the app (`docs/images/themes-preview.jpg`) and a "Versions & changelog" section.

**Database:** none.

**Why it matters:** you can see what changed, when and why, and check which version a screen is running. You can point anyone to a release page instead of re-explaining features. It also sets the habit for every future change.

---

## [0.8.0] - 2026-12-11 · Reactions on photos and videos · [PR #8](https://github.com/troinux-dev/birthdaywishes/pull/8)

**Added**
- Every photo and video in the slideshow gets the same **❤️ 🥂 🥳 👏** reaction bar as wishes: one reaction per visitor, changeable, no login.
- Customize → Photos & videos shows each item's reaction counts.

**Changed**
- Photo and video slides stack the media, its caption and its reactions, sized so the bar is always visible:
  - phones: media up to 50% of the screen height
  - phones in landscape: up to 44%
  - TV and desktop: up to 62%

**Fixed**
- In phone landscape, the reaction bar no longer covers the bottom controls.

**Database:** `media.reactions` (jsonb), plus `react_to_media()`. It accepts only the four emojis and changes a count by exactly ±1. Visitors still can't edit media.

**Why it matters:** photos and videos are often the emotional high point of a birthday page. Letting guests react to them, not just to text, doubles the ways people take part. You can also see which memories landed best.

---

## [0.7.0] - 2026-12-11 · Four reactions, one per visitor + mobile pass · [PR #7](https://github.com/troinux-dev/birthdaywishes/pull/7)

**Changed**
- The reaction set is now **❤️ Love · 🥂 Cheers · 🥳 Party · 👏 Applause**.
- **One reaction per visitor per wish:** tap another emoji to move it, or tap the same one to remove it. Each browser remembers its own choice.
- Customize → Messages shows only the reactions a wish has actually received.

**Improved (mobile)**
- Every screen was audited at 360 px, 390 px, phone landscape and tablet sizes, and nothing spills off the side.
- Bigger tap areas, with the same look:
  - slideshow dots
  - colour swatches
  - text links
  - Hide/Show, Copy and delete buttons

**Database:** reaction counts moved into one `wishes.reactions` jsonb map, so the emoji set can change without new columns. `react_to_wish()` was updated to match.

**Why it matters:** a single, clear choice keeps counts honest: one guest can't pile on every emoji. Most guests open the link on a phone, so making every button easy to hit removes friction exactly where they are.

---

## [0.6.0] - 2026-12-11 · Wish reactions · [PR #6](https://github.com/troinux-dev/birthdaywishes/pull/6)

**Added**
- Reaction buttons under every wish in the slideshow (first set: ❤️ 👏 🎂). Anyone with the link can tap them, without logging in.
- Counts change on screen as soon as you tap, with a floating-emoji burst, and update live on every screen showing the page.
- Reacting restarts the slide timer, so the wish stays put while someone is tapping.

**Database:** reaction counters on `wishes`, plus `react_to_wish()`. It changes one counter by ±1 and never goes below zero. Visitors still can't edit wishes.

**Why it matters:** turns the slideshow from something people watch into something they join in. It's a low-effort way for guests who won't write a message to still show love.

---

## [0.5.0] - 2026-12-10 · Guest wishes (no login) · [PR #5](https://github.com/troinux-dev/birthdaywishes/pull/5)

**Added**
- **Leave a wish** on the celebrate page and the slideshow. Anyone with the link writes a message, adds their name and picks a card colour, with no account needed. The new wish appears straight away and live on every screen.
- An empty slideshow invites guests to be the first to leave a wish.
- Customize → Messages has **Hide / Show** and **Delete** on every wish.

**Safety**
- Guests can post but can't edit, hide or delete anything.
- Spam brake: at most 30 wishes per birthday per 10 minutes, and 1,000 in total.
- Each browser has to wait 15 seconds between wishes.

**Fixed (during review)**
- The wish form now closes and jumps to the new wish after sending.
- Styled the celebrate-page button.

**Database:** `wishes.hidden`, a public insert policy (visible wishes only), and a guard trigger that applies the flood limits and blocks backdated wishes.

**Why it matters:** this is the core value of the product. The birthday person's friends and family fill the page themselves, so you no longer have to collect and type every message. You keep control over what appears.

---

## [0.4.0] - 2026-12-10 · Production-ready hosting · [PR #4](https://github.com/troinux-dev/birthdaywishes/pull/4)

**Changed**
- The share-image fonts are bundled with the app (`assets/og-fonts/`), so link previews work on hosts that run Next.js as a "standalone" build, such as Hostinger.
- If a font can't be loaded, the share image falls back to the default font instead of failing.
- The README documents the exact hosting settings.

**Database:** none.

**Why it matters:** WhatsApp and social previews are how most guests first see the page. This makes sure they never break in production, whichever host serves the site.

---

## [0.3.0] - 2026-12-10 · Themes · [PR #3](https://github.com/troinux-dev/birthdaywishes/pull/3)

**Added**
- A per-birthday **theme picker** on the dashboard and in Customize. Changes apply instantly and save.
  - **Midnight Gold:** night sky, gold lettering, candy balloons (the default)
  - **Sky Sprint:** an original blue & white cartoon look, with clouds, speed lines and outlined comic lettering
  - **Sunset Pop:** coral, peach and plum
- Balloons, bunting, confetti, slideshow cards and the share image all follow the theme.

**Database:** `birthdays.theme` (default `midnight`).

**Why it matters:** each person gets a page that fits them, playful for a child's party or elegant for a milestone. That makes each page feel personal rather than templated.

---

## [0.2.0] - 2026-12-10 · Share previews, faster media, smarter dashboard · [PR #2](https://github.com/troinux-dev/birthdaywishes/pull/2)

**Added**
- **Share previews:** each birthday link shows "Happy Birthday, Name! 🎉" with a festive card image in WhatsApp and on social media. Birthday pages are kept out of search engines.
- The dashboard sorts birthdays by next birthday, with **Today 🎉 / Tomorrow / In N days** badges.

**Improved**
- Photos are shrunk in the browser before upload: longest side 2,560 px, WebP or JPEG. In testing, 6.3 MB became about 690 KB.
- HEIC photos get a clear error in browsers that can't read them.
- The slideshow loads the next photo or video ahead of time.

**Database:** none.

**Why it matters:**
- A rich preview gets far more taps than a bare link.
- Smaller photos upload fast on mobile data and keep a TV slideshow smooth.
- The dashboard shows whose birthday needs attention next.

---

## [0.1.0] - 2026-12-10 · MVP: a birthday page for every person · [PR #1](https://github.com/troinux-dev/birthdaywishes/pull/1)

**Added**
- **Admin dashboard** with email and password sign-in. Google sign-in is prepared but switched off. Only admins can create or edit birthdays.
- **One site per birthday** at `/b/<yyyyMMdd><firstname>`, for example `/b/20151210justin`. The address is unique and never changes once created. Optional subdomains (`<slug>.<domain>`) are supported.
- **Celebrate page:** "Happy Birthday [Name Surname]" and "Here's to [Age] years…", with the age worked out from the date of birth, plus balloons (some carrying uploaded photos), bunting and confetti. Built for fullscreen.
- **Slideshow page:** fullscreen messages, photos and short videos (up to 60 s, 50 MB).
- **Customize panel:** edit details, upload media, add messages.
- Keyboard shortcuts, and controls that hide automatically for TV display.

**Database:** `admins`, `birthdays` (with a trigger that builds each address), `wishes`, `media`, Row Level Security throughout, a `get_birthday()` lookup for visitors, a public-read storage bucket and realtime updates.

**Why it matters:** this replaces a slideshow put together by hand with a shareable, good-looking birthday page that takes about a minute to set up. It runs on one hosted stack with no servers to manage.

---

## [0.0.0] - 2026-12-10 · Repository created

- Empty repository (`README.md` only). This is the baseline the versions above build on.

[0.18.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.1...v0.18.0
[0.20.5-dev.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.5-dev.2...v0.20.5-dev.3
[0.20.5-dev.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.5-dev.1...v0.20.5-dev.2
[0.20.5-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.4...v0.20.5-dev.1
[0.20.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.4-dev.4...v0.20.4
[0.20.4-dev.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.4-dev.2...v0.20.4-dev.4
[0.20.4-dev.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.4-dev.1...v0.20.4-dev.2
[0.20.4-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.3...v0.20.4-dev.1
[0.20.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.3-dev.1...v0.20.3
[0.20.3-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.2...v0.20.3-dev.1
[0.20.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.2-dev.1...v0.20.2
[0.20.2-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.1...v0.20.2-dev.1
[0.20.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.1-dev.2...v0.20.1
[0.20.1-dev.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.1-dev.1...v0.20.1-dev.2
[0.20.1-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0...v0.20.1-dev.1
[0.20.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.10...v0.20.0
[0.20.0-dev.10]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.9...v0.20.0-dev.10
[0.20.0-dev.9]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.8...v0.20.0-dev.9
[0.20.0-dev.8]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.7...v0.20.0-dev.8
[0.20.0-dev.7]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.6...v0.20.0-dev.7
[0.20.0-dev.6]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.5...v0.20.0-dev.6
[0.20.0-dev.5]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.4...v0.20.0-dev.5
[0.20.0-dev.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.3...v0.20.0-dev.4
[0.20.0-dev.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.2...v0.20.0-dev.3
[0.20.0-dev.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.20.0-dev.1...v0.20.0-dev.2
[0.20.0-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.19.0...v0.20.0-dev.1
[0.19.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.19.0-dev.5...v0.19.0
[0.19.0-dev.5]: https://github.com/troinux-dev/birthdaywishes/compare/v0.19.0-dev.4...v0.19.0-dev.5
[0.19.0-dev.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.19.0-dev.3...v0.19.0-dev.4
[0.19.0-dev.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.19.0-dev.2...v0.19.0-dev.3
[0.19.0-dev.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.19.0-dev.1...v0.19.0-dev.2
[0.19.0-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.18.0-dev.7...v0.19.0-dev.1
[0.18.0-dev.7]: https://github.com/troinux-dev/birthdaywishes/compare/v0.18.0-dev.6...v0.18.0-dev.7
[0.18.0-dev.6]: https://github.com/troinux-dev/birthdaywishes/compare/v0.18.0-dev.5...v0.18.0-dev.6
[0.18.0-dev.5]: https://github.com/troinux-dev/birthdaywishes/compare/v0.18.0-dev.4...v0.18.0-dev.5
[0.18.0-dev.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.18.0-dev.3...v0.18.0-dev.4
[0.18.0-dev.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.18.0-dev.2...v0.18.0-dev.3
[0.18.0-dev.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.18.0-dev.1...v0.18.0-dev.2
[0.18.0-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0...v0.18.0-dev.1
[0.17.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.11...v0.17.0
[0.17.0-dev.11]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.10...v0.17.0-dev.11
[0.17.0-dev.10]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.9...v0.17.0-dev.10
[0.17.0-dev.9]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.8...v0.17.0-dev.9
[0.17.0-dev.8]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.7...v0.17.0-dev.8
[0.17.0-dev.7]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.6...v0.17.0-dev.7
[0.17.0-dev.6]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.5...v0.17.0-dev.6
[0.17.0-dev.5]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.4...v0.17.0-dev.5
[0.17.0-dev.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.3...v0.17.0-dev.4
[0.17.0-dev.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.2...v0.17.0-dev.3
[0.17.0-dev.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.17.0-dev.1...v0.17.0-dev.2
[0.17.0-dev.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.7...v0.17.0-dev.1
[0.16.7]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.6...v0.16.7
[0.16.6]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.5...v0.16.6
[0.16.5]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.4...v0.16.5
[0.16.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.3...v0.16.4
[0.16.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.2...v0.16.3
[0.16.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.1...v0.16.2
[0.16.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.16.0...v0.16.1
[0.16.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.15.3...v0.16.0
[0.15.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.15.2...v0.15.3
[0.15.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.15.1...v0.15.2
[0.15.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.15.0...v0.15.1
[0.15.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.13.1...v0.14.0
[0.13.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.13.0...v0.13.1
[0.13.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.12.6...v0.13.0
[0.12.6]: https://github.com/troinux-dev/birthdaywishes/compare/v0.12.5...v0.12.6
[0.12.5]: https://github.com/troinux-dev/birthdaywishes/compare/v0.12.4...v0.12.5
[0.12.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.12.3...v0.12.4
[0.12.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.12.2...v0.12.3
[0.12.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.12.1...v0.12.2
[0.12.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.10.4...v0.11.0
[0.10.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.10.3...v0.10.4
[0.10.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.10.2...v0.10.3
[0.10.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.9.5...v0.10.0
[0.9.5]: https://github.com/troinux-dev/birthdaywishes/compare/v0.9.4...v0.9.5
[0.9.4]: https://github.com/troinux-dev/birthdaywishes/compare/v0.9.3...v0.9.4
[0.9.3]: https://github.com/troinux-dev/birthdaywishes/compare/v0.9.2...v0.9.3
[0.9.2]: https://github.com/troinux-dev/birthdaywishes/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/troinux-dev/birthdaywishes/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/troinux-dev/birthdaywishes/compare/v0.0.0...v0.1.0
[0.0.0]: https://github.com/troinux-dev/birthdaywishes/tree/v0.0.0
