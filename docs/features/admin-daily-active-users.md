# Admin: daily active users

Item: #86 · Release: #79 · Design: board 34 "Daily active users" (menu page of the design canvas) · Version: v0.20.0-dev.5

## Why
Admins want to see whether people use Wish Well every day, and whether guests who open birthday pages turn into account users.

## People
- **Admin:** reads the chart on the admin dashboard's Accounts tab.
- **Account user / guest:** counted, privately, once a day.

## User stories
| # | As a… | I want… | so that… |
|---|---|---|---|
| US1 | Admin | a bar chart of daily active users on the Accounts tab | I see whether the app is used every day |
| US2 | Admin | each day split into account users and guests | I see who is driving use, and whether guests become users |
| US3 | Admin | 7, 30 and 90 days | I can compare this week with the last months |
| US4 | Anyone using Wish Well | to be counted without my name, email or address being stored | my privacy is kept |

## Functional requirements
- **F1.** On the Accounts tab, right after the KPI tiles: "Daily active users", a stacked bar per day: account users (blue `#3D8EF5`) below, guests (orange `#E07A3C`) above, with a legend.
- **F2.** Range: 7, 30 (default) or 90 days. Every day shows, zeros included.
- **F3.** Hover or tap a bar: the date, account users, guests and the total. The summary line gives today's numbers and the daily average.
- **F4.** Account user = signed in and used the app that day (once a day per browser, from any app screen) or opened a page signed in. Guest = opened a birthday page without signing in, counted by the browser's one-way key.
- **F5.** Days are South African days (Africa/Johannesburg).
- **F6.** Who counts as active (F4) and that no names, emails or IP addresses are kept is explained in a tooltip on the info icon beside the title: hover or tap to open; tap elsewhere or Escape to close (v0.20.1-dev.1, #103). Since v0.20.1-dev.2 (#106) every explanation on the admin dashboard (chart subtitles and section notes) uses the same shared tooltip.

## Security and privacy requirements
- **S1.** `daily_activity` stores only `(day, kind, sha256 code)`: no user id, email, name, IP or page. It has no foreign keys and no direct access for anyone.
- **S2.** `note_activity` is internal (no execute for anon or signed-in users). `touch_activity` only counts the caller. `admin_daily_active` checks `is_admin()` and returns daily totals only.
- **S3.** At most 50,000 guests a day are recorded; rows older than 400 days are dropped.

## Look and feel
- The admin dashboard's dark cards; colours validated for colour-blind readers on the dark surface; a 2 px gap between the two parts of a bar; rounded tops.
- A screen-reader table of the same numbers; no sideways scroll on a phone.

## Acceptance tests
`scripts/e2e/dau_e2e.py` (17 checks): counting once a day for guests and account users, one-way codes, the chart's place, legend, colours, ranges, tooltip, the table, and non-admins being refused.

## Out of scope
Weekly or monthly active users, retention cohorts, per-page activity.
