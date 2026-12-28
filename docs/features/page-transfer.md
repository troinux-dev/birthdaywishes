# Page transfer: user stories and requirements

**Status:** built on `develop` in v0.19.0-dev.1, waiting for user testing. **Design:** board 29 on the design canvas ("Transfer a page with a magic link"). **Data model:** [data-model.md](../architecture/data-model.md#uml-page-transfer-sequence-v0190-dev1).

## Why

People often make a birthday page *for* someone: a partner, a parent, a friend. After the day, the birthday person should own their page, with every photo, video and wish, without anything being copied, lost or exposed to the wrong person.

## People

- **Owner (A):** the account that manages the page today. Usually the person who made it.
- **New owner (B):** the person the page is going to. They may not have an account yet.
- **Someone else:** anyone else who sees the link, for example in a forwarded chat.

## User stories

| # | As… | I want… | So that… |
|---|---|---|---|
| US1 | Owner | to start a transfer from the page itself (More › Transfer page) | I find it where I manage everything else |
| US2 | Owner | to choose who gets the page by typing their email | only that person can take it |
| US3 | Owner | to choose whether I keep a view-only copy or remove it from my account | I can still watch the memories, or let go completely |
| US4 | Owner | to get a link shown in the app, and share it myself (WhatsApp, a text, anything) | nothing is sent by SMS or email behind my back, and sharing it is my agreement |
| US5 | Owner | Copy and Share to include a short note on what the link does and how to use it | the new owner knows exactly what to do |
| US6 | Owner | to see a transfer is waiting, and cancel it or make a new link | I stay in control until it's accepted |
| US7 | New owner | to open the link, sign in or sign up with the invited email, see what I'm getting, and tap Accept | it takes a minute and I know what I'm agreeing to |
| US8 | New owner | to land on my page as its owner, with everything on it, and the guest link unchanged | guests don't need a new link |
| US9 | Someone else | to be told clearly the link isn't for my account, without seeing the page | the owner's page stays private |
| US10 | Owner | to undo the transfer for 24 hours | a mistake can be fixed |
| US11 | Old owner who kept a copy | to see the page on my Home, then in Memories, tagged View only | I keep the memories without being able to change them |
| US12 | Both | an alert when the transfer happens (and if it's undone) | nobody is surprised |

## Requirements

### Functional

- **R1. Entry point:** Page › More › **Transfer page**, just above Sign out. Owner only; admins acting on a report can't transfer.
- **R2. Set-up sheet:** new owner's email (validated), and "After the transfer, you": **Keep it, view only** (default) or **Remove it from my account**. A note says you stop managing the page once accepted and can undo for 24 hours. Button: **Create transfer link**.
- **R3. The link:** `https://<site>/t/<secret>`, shown once on the owner's screen with **Share** and **Copy**. Both share this note with the link:
  > *[Name] is giving you [Page name]'s birthday page on Wish Well, with every photo, video and wish. To accept: open this link, sign in (or sign up) with [email], then tap "Accept the page". It only works for that email, works once, and expires in 24 hours.*
- **R4. Waiting state:** the sheet and the page's Home card show "Transfer to … · waiting · time left", with **Cancel**. Reopening the sheet shows the waiting transfer; the link isn't shown again, but **Make a new link** replaces it (the old one stops working).
- **R5. Opening the link:**
  - Signed out: a Wish Well sign-in or sign-up screen explaining the link. After signing up and verifying, Home brings the person back to the link (for up to 24 hours).
  - Right account: preview of the page (name, date, photo and wish counts), whether the old owner keeps a view-only copy, **Accept the page** and **Not now**.
  - Wrong account: "This link isn't for this account", the invited email masked (n•••@example.com), **Switch account**. The page isn't shown.
  - Expired, cancelled, already used, made-up or blocked links each get a plain message.
- **R6. Accept:** the page, with all its photos, videos and wishes, moves to the new owner in one step. Guest link unchanged. Success screen: "It's yours now" › **Open my page**.
- **R7. Old owner afterwards:**
  - Kept a copy: the page stays on Home (and goes to Memories after the day) tagged **View only · owned by [name]**. Opening it shows the guest view with a slim "View only · owned by [name]" bar. They can leave a wish. They can't customise, upload, hide, invite or transfer. The card's ⋯ menu offers **Remove from my account**.
  - Removed: the page leaves Home and Memories.
  - Either way, Undo lives in **Alerts** (v0.19.0-dev.5): the "…’s page was transferred" alert has **OK** and **Undo · time left**, for 24 hours. Events shows no transfer notices.
- **R8. Undo:** gives full ownership back. The new owner keeps it view only and is told.
- **R9. Alerts:** notices go to the **Alerts** tab (with the badge), never the Events tab. When a page is accepted, the new owner gets "…’s page is yours now" (OK). The old owner gets "…’s page was transferred" (OK · Undo). After an undo, the new owner gets "…’s page went back" (OK only: they can't undo), and the old owner's alert clears.

### Security

- **S1. Bound to one email:** only a signed-in account with that email, verified, can accept.
- **S2. One use, 24 hours, one at a time:** one pending link per page; a new link cancels the old one; at most 5 links per page per day.
- **S3. Secret stored hashed:** only a SHA-256 hash of the link's 128-bit secret is kept. Nobody can read it later, admins included.
- **S4. Database-enforced:** ownership changes only inside `accept_page_transfer` / `undo_page_transfer`. The owner guard blocks every other owner change. Tables have row-level security; nobody reads `page_transfers` directly.
- **S5. No leaks:** the link page shows nothing about the page until the right account is signed in.
- **S6. Blocked pages:** hidden or reported pages can't be transferred. The new owner can't pass a page on during the 24-hour undo window.

### Look and feel

- Uses the app's own pieces: bottom sheet (`Sheet`), notch menu item (`SubItem`), DM Sans, sky primary `#38B6FF` with navy text, cream sheet, pill buttons, 44 px+ touch targets. It works on phones at 390 px with no sideways scroll.
- Matches board 29, screens 1–5 and 4b.

## Acceptance tests

Automated in `scripts/e2e/transfer_e2e.py` (36 checks) and a database rule test on dev (18 checks, rolled back).

## Out of scope (later)

- Co-host (old owner can still add photos).
- Email confirmations (the alerts are in the app for now).
