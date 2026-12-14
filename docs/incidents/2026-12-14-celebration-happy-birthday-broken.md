# Incident: "Happy Birthday" broken on the celebration day

| | |
|---|---|
| **Reported** | 2026-12-14 15:17 (SAST) by the owner: the celebration page on the actual day doesn't show the complete "Happy Birthday" |
| **Affected** | Every celebration and memories page, all 53 themes, most screen sizes |
| **Not affected** | Countdown pages, wishes slideshow, dashboard, admin |
| **Introduced** | v0.14.0 (PR #31, commit `969a27a`), live from 2026-12-11 22:23 |
| **Fixed** | v0.16.7 (PR #43) |
| **Data loss** | None. Pages, wishes and media were never touched; this was styling only. |

## What people saw

The big animated "Happy Birthday" headline came out as a few scattered letters (for example `H`, `aB` and a `p` half off the right edge). Most letters were missing or pushed off screen. The name, tagline and buttons below still showed.

![Before](../images/v0.16.7/before-after.jpg)

## Root cause

A CSS class-name collision.

- The celebration headline draws each letter as its own element with the class **`ch`** (`.hb .ch`), so the letters can drop in one by one.
- The admin dashboard (v0.14.0) added chart containers with the same short class name, styled globally:

  ```css
  .ch { position: relative; width: 100%; min-height: 220px; touch-action: pan-y; }
  ```

- `globals.css` loads on every page, so that rule also hit every celebration letter. Each letter became **100 % of the line wide and at least 220 px tall**. The 13 letters spread out and wrapped across many lines, and most were pushed below or beside the screen.

## Why it wasn't caught

1. **The countdown is what people see first.** Nearly every test page was in its countdown phase, and the countdown doesn't use `.ch`. The celebration view only appears on the day itself.
2. **The theme regression suite** checks colours, fonts, balloons and bunting on the countdown and the theme picker. It never measured the celebration headline letter by letter.
3. **Admin tests** only looked at `/admin`, where `.ch` worked as intended.
4. **Short, generic class names** (`ch`) are easy to reuse by accident across features. Admin classes were otherwise prefixed `adm-`, but the chart ones weren't.

## Fix (v0.16.7)

- Renamed the admin chart classes: `.ch` → `.adm-chart`, `.ch-tip` → `.adm-chart-tip`. Nothing else changes; the celebration letters get their own styles back.
- Audited every CSS rule added since v0.13.1 (185 selectors) for any other rule targeting a class that older screens use. None found: the 6 matches are scoped inside new containers (`.owner-notice .ghost-sm` and so on) or deliberate (hiding the Start link while a pop-up is open).

## Verification

- **New celebration audit** (`scripts/celebration-audit.py`): 53 themes × 7 screen sizes (1440×900, 1280×720, 1024×768, 768×1024, 390×844, 360×640, 844×390 landscape) = 371 renders. For every letter of "Happy Birthday" it checks the letter is fully on screen, has a real width, and isn't clipped by a parent (balloons and confetti drifting in front are part of the design, so overlap isn't counted); it also checks the name, tagline and "Start the slideshow" button are on screen.
  - Before the fix (same audit against the live code): **371 of 371 renders fail**, i.e. every theme at every size, phones included.
  - After the fix: **0 of 371 renders fail** (every letter on screen and unclipped; name, tagline and slideshow button on screen) in all 53 themes at all 7 sizes.
- Full regression: sharing, accounts, moderation, admin scroll, Accounts tab, not-found, Start-your-own and theme suites.

## Prevention

- **Prefix feature classes.** Admin UI classes all start with `adm-`; new features use their own prefix (`share-`, `report-`, `notice-`), never short generic names like `ch`, `row`, `tip`, `card`.
- **The celebration audit is part of the release checks** for any change to `globals.css`, next to the theme regression suite.
- **Test every phase.** Visual checks now include a page whose celebration day is today, not only countdown pages.
