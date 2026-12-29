# App look and feel on phones (full screen in the browser)

**Status:** built on `develop` in v0.20.0-dev.1, waiting for user testing. **Item:** #78 · **Release:** #79 · **Design:** board 30 ("Full-screen app on phones").

## Why

Most people open Wish Well from a link, in their phone's browser. It should feel like an app straight away: only the phone's status bar (time, battery) at the top, with no address bar or browser menus. That makes Wish Well a cross-platform app with no store and no install.

## What phones allow

- **No browser lets a website go full screen by itself as it opens.** This is a security rule. Full screen needs a person's touch first.
- **Android browsers** (Chrome, Huawei Browser, Samsung Internet) can go full screen while *keeping* the status bar (`navigationUI: "show"`).
- **iPhone Safari** never lets a website hide its bars. Scrolling shrinks them to a small address strip. Only Home Screen apps are fully bar-free.
- **Added to the Home Screen** (any phone), Wish Well already opens with only the status bar (`display: standalone`).

## User stories

| # | As… | I want… | So that… |
|---|---|---|---|
| US1 | Phone user (Android) | Wish Well to go full screen on my first touch, keeping the time and battery | it looks like an app without installing |
| US2 | Phone user | the first touch to still do what I tapped | I don't waste a tap |
| US3 | Phone user | full screen to come back after a file picker, share sheet or back gesture | it stays app-like |
| US4 | Phone user | to turn full screen off and have it stay off | I'm in control |
| US5 | Phone user | a fixed app frame where only the content scrolls | it feels like an app, not a website |
| US6 | Phone user | the browser colour to match the blue header | what's left of the browser blends in |
| US7 | Home Screen user | the opening screen and status bar in Wish Well blue, with a proper app tile | it looks finished |
| US10 | Phone user | the dates, month filters and a slim calendar bar to stay in view while I scroll | I never lose my place |
| US9 | Phone user | the blue header to shrink while I scroll and come back at the top | more of the app shows |
| US8 | Computer user | nothing to change | full screen stays my choice |

## Requirements

- **R1.** On touch phones in the browser (not the installed app, not computers), the first `touchend` or `click` calls `requestFullscreen({ navigationUI: "show" })`. The touch carries on as normal.
- **R2.** A "Tap anywhere for full screen" hint shows at the top until full screen is on (at most 6 s).
- **R3.** When full screen ends (file picker, share sheet, back), the next touch turns it on again, unless the person turned it off.
- **R4.** The Fullscreen buttons (More menu, guest controls, F key) save the choice: off stays off (`ww:fs-off`), and turning it on clears that.
- **R5.** A fixed app frame (v0.20.0-dev.2, #81): the blue header (title, tabs, search) and the bottom menu stay put, and only the cream content area scrolls inside the frame. The page itself never scrolls. Birthday pages keep their fixed stage.
- **R10. Header that shrinks on scroll** (v0.20.0-dev.3, #84, board 32). At the top of a screen the header is full: logo, account, date, title, and the search or action. Once the content scrolls past 40 px it becomes a slim bar:
  - the date hides;
  - the logo stays;
  - the title moves up beside the logo at 21 px;
  - the search or action becomes compact (40 px).

  It grows back under 8 px; the two thresholds stop it flickering. The change takes 0.28 s, with no animation when reduced motion is on.
- **R11. Pinned while you scroll** (v0.20.0-dev.4, #87, board 33). Home › Events' dates strip and Home › Memories' month filters pin flush under the header while the list scrolls under them. A soft shadow shows only while they're pinned. The Alerts tab's Alerts / Schedules tabs pin the same way (v0.20.4-dev.4, #125).
- **R12. Calendar month folds** (v0.20.0-dev.10, #98; replaces the overlay bar of dev.4–dev.8).
  - The month starts open only if it and your events fit on the screen, so nothing needs scrolling. Otherwise it starts folded to one week: the picked day's, else today's, else the month's first.
  - Starting to scroll folds it to a week. The folded week stays at the top while the list scrolls.
  - A "Show month / Hide month" button beside the legend opens or folds it at any time.
  - Previous and next month and swiping work either way, and the month name shows once.
- **R13. Admin only on the Account tab.** Home has no Admin card. The Account tab's Admin row opens the dashboard, or its reports with an "N to review" tag when pages are reported.
- **R14. Account tab** (v0.20.0-dev.6, #90). Your name, email and avatar stay pinned under the header while the page scrolls, slimmer and with a soft shadow. Plan & billing is folded into one row showing your plan; tap it to open the plan, Billing history and Payment method, and tap again to fold it.
- **R15. Centred on computers** (v0.20.2-dev.1, #110). From 900 px wide, every app screen except Home is one centred 760 px column, and its header (logo, date, title, account) lines up with that column. Home keeps its wide card grid. Phones are unchanged.
- **R6.** `theme-color` is the header blue (#1A86D9) on app screens and is restored on birthday pages.
- **R7.** Edge to edge: `viewport-fit=cover`, a black-translucent status bar on iPhone Home Screen apps, and a header padded by the safe-area inset.
- **R8.** Manifest: background and theme colour #1A86D9; a rounded-tile icon with transparent corners; a full-bleed icon for launchers that crop (`purpose: maskable`).
- **R9.** The iPhone "Add to Home Screen" prompt is unchanged (asked once).

## Acceptance tests

`scripts/e2e/fullscreen_e2e.py` (20 checks): Android phone emulation, a guest without an account, and a computer.

On a real phone (dev site), check:
- the status bar stays while the address bar goes;
- full screen comes back after the photo picker.

## Out of scope

- The Google Play app (#68) opens with only the status bar from the first launch.
