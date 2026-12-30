# Data model: ERD and UML

**Rule:** every design that changes the database updates this page (ERD + UML) in the same pull request.

Last updated: **v0.20.5-dev.3** (payments, #130/#132). New in v0.20.5-dev.2: billing tables (`billing_prices`, `billing_settings`, `billing_price_changes`, `billing_provider_plans`, `billing_checkouts`, `subscriptions`, `billing_events`), `birthdays.legacy` (pages made before launch, free forever, not counted towards plan limits) and `account_plans.tier`; functions `my_plan`, `tier_of`, `billing_region`, `admin_set_pricing`; the owner guard now enforces plan page limits. v0.20.0-dev.5 (daily active users, #86): `daily_activity`, one row per person per day (`account` or `guest`) as a one-way code; written by `touch_activity` and `record_view` through the internal `note_activity`, read by admins only as daily totals through `admin_daily_active`. v0.19.0-dev.5: `owner_notices.transfer_id`, so Alerts can offer Undo on a transfer notice. v0.19.0-dev.1: `page_transfers` and `page_viewers`; the owner guard lets ownership change only inside a transfer. Earlier: v0.18.0-dev.5 `media.hidden`; dev.10 `push_subscriptions`; dev.9 `page_views`.

## ERD

```mermaid
erDiagram
  AUTH_USERS ||--o{ BIRTHDAYS : "owns (owner_id)"
  AUTH_USERS ||--o| ACCOUNT_PLANS : "plan"
  AUTH_USERS ||--o{ OWNER_NOTICES : "receives"
  AUTH_USERS ||--o{ SAVED_BIRTHDAYS : "saves (v0.17)"
  AUTH_USERS ||--o| NOTIFICATION_PREFS : "defaults (v0.17)"
  AUTH_USERS ||--o{ PUSH_SUBSCRIPTIONS : "devices with notifications on (v0.17 dev.10)"
  BIRTHDAYS ||--o{ WISHES : "collects"
  BIRTHDAYS ||--o{ MEDIA : "shows"
  BIRTHDAYS ||--o{ PAGE_REPORTS : "reported in"
  BIRTHDAYS ||--o| PAGE_ALERT_PREFS : "schedule (v0.17)"
  BIRTHDAYS ||--o{ GUEST_REMINDERS : "guests to remind (v0.17)"
  BIRTHDAYS ||--o{ PAGE_VIEWS : "seen by devices (v0.17 dev.9)"
  BIRTHDAYS ||--o{ PAGE_TRANSFERS : "handed over by (v0.19 dev.1)"
  AUTH_USERS ||--o{ PAGE_TRANSFERS : "from / to"
  BIRTHDAYS ||--o{ PAGE_VIEWERS : "watched view-only by (v0.19 dev.1)"
  AUTH_USERS ||--o{ PAGE_VIEWERS : "keeps a view-only copy"
  PAGE_TRANSFERS |o--o{ OWNER_NOTICES : "notice with Undo (v0.19 dev.5)"
  ADMINS }o..o{ AUTH_USERS : "by email"
  AUTH_USERS ||--o| SUBSCRIPTIONS : "paid plan (v0.20.5)"
  AUTH_USERS ||--o{ BILLING_CHECKOUTS : "payments (v0.20.5)"
  BILLING_PRICES }o..o{ BILLING_CHECKOUTS : "priced from (region, tier)"
  BILLING_SETTINGS ||..o{ BILLING_CHECKOUTS : "upgrade % and rand rates"
  BILLING_PROVIDER_PLANS ||..o{ SUBSCRIPTIONS : "Paystack plan code"
  BILLING_CHECKOUTS ||..o{ BILLING_EVENTS : "confirmed by (reference)"
  AUTH_USERS ||--o{ BILLING_PRICE_CHANGES : "admin changed"
  AUTH_USERS ||--o{ BILLING_SETTINGS : "last updated by"

  AUTH_USERS { uuid id PK  text email  timestamptz created_at  timestamptz last_sign_in_at }
  ADMINS { text email PK }
  BIRTHDAYS {
    uuid id PK
    text slug UK "20261225-amara-k7q2z9, never changes"
    uuid owner_id FK
    boolean legacy "v0.20.5: made before payments launched; free forever, not counted"
    text first_name
    text last_name
    date birth_date
    date celebrate_on "reveal day"
    text timezone "IANA, validated"
    text tagline "welcome line, {age}"
    text theme
    jsonb theme_options
    text moderation "ok | hidden"
    text moderation_reason
    text moderation_note
    timestamptz review_requested_at
    timestamptz created_at
  }
  WISHES { uuid id PK  uuid birthday_id FK  text from_name  text body  text color  boolean hidden  jsonb reactions  timestamptz created_at }
  MEDIA { uuid id PK  uuid birthday_id FK  text kind  text path UK  text caption  boolean in_balloons  boolean hidden "v0.18 dev.5"  jsonb reactions }
  PAGE_REPORTS { uuid id PK  uuid birthday_id FK  text reason  text note  text email  text visitor "one-way code"  timestamptz closed_at  text outcome }
  ACCOUNT_PLANS { uuid user_id PK  text plan "free | paid"  text tier "free | pro | pro_plus (v0.20.5)"  timestamptz paid_since }
  BILLING_PRICES { text region PK "za | us | uk | eu | row"  text tier PK "pro | pro_plus"  text currency "ZAR USD GBP EUR"  numeric amount  timestamptz updated_at }
  BILLING_SETTINGS { boolean id PK "one row"  int upgrade_discount_pct "0-100, default 50"  numeric zar_per_usd  numeric zar_per_gbp  numeric zar_per_eur  timestamptz updated_at  uuid updated_by FK }
  BILLING_PRICE_CHANGES { bigint id PK  uuid changed_by FK  timestamptz changed_at  jsonb before  jsonb after  boolean apply_to_renewals }
  BILLING_PROVIDER_PLANS { text provider PK  text tier PK  int amount_cents PK  text plan_code "made on first use"  timestamptz created_at }
  BILLING_CHECKOUTS { text reference PK "ww_…"  uuid user_id FK  text kind "new | upgrade"  text tier  text mode "renew | once"  text region  text shown_currency  numeric shown_amount  int amount_cents "rand cents charged"  text status "pending | paid | failed | refunded"  text card_country  text card_last4  text channel  timestamptz created_at  timestamptz paid_at  timestamptz refunded_at }
  SUBSCRIPTIONS { uuid user_id PK  text provider  text tier  text mode "renew | once"  text status "active | non_renewing | past_due | cancelled | expired | refunded"  timestamptz period_start  timestamptz period_end  text customer_code "server only"  text subscription_code "server only"  text email_token "server only"  text card_last4  text last_reference  timestamptz updated_at }
  BILLING_EVENTS { bigint id PK  text provider  text event_key "sha256 of the body, unique per provider"  text type  text reference  timestamptz received_at  jsonb payload }
  OWNER_NOTICES { uuid id PK  uuid owner_id FK  text title  text body  text tone  uuid transfer_id FK "v0.19 dev.5: set on the old owner's transfer notice"  timestamptz read_at "OK in Alerts sets it" }
  SAVED_BIRTHDAYS {
    uuid id PK
    uuid owner_id FK
    text first_name
    text last_name
    int birth_month
    int birth_day
    int birth_year "optional"
    text relation
    int_array remind_days "null = account default; subset of 30,10,5,1,0"
  }
  NOTIFICATION_PREFS { uuid user_id PK  int_array remind_days "default 30,10,5"  text wishes "instant | daily | off"  text_array channels "app, email, calendar"  int send_hour  text timezone }
  PAGE_ALERT_PREFS { uuid birthday_id PK  int_array remind_days "null = default"  text wishes "null = default" }
  GUEST_REMINDERS { uuid id PK  uuid birthday_id FK  text endpoint "https push endpoint"  text p256dh  text auth  timestamptz sent_open_at  timestamptz sent_memories_at }
  REMINDER_LOG { text kind PK  text ref PK  date sent_on PK }
  PAGE_VIEWS {
    bigint id PK
    uuid birthday_id FK
    text device "sha256(page id + browser traits + network), one-way"
    text local_key "sha256(page id + random browser id), optional"
    timestamptz first_at "counts as new guest that day"
    timestamptz last_at
    int visits "repeat visits 30+ min apart"
  }
  PAGE_TRANSFERS {
    uuid id PK
    uuid birthday_id FK
    uuid from_owner FK
    text to_email "the only email that can accept"
    text token_hash UK "sha256 of the link secret; the secret is never stored"
    boolean keep_copy "old owner keeps it view only"
    text status "pending | cancelled | accepted | undone"
    timestamptz expires_at "created + 24 h"
    uuid to_owner FK
    timestamptz accepted_at
    timestamptz undo_until "accepted + 24 h"
  }
  PAGE_VIEWERS { uuid birthday_id PK  uuid user_id PK  timestamptz created_at }
  PUSH_SUBSCRIPTIONS { uuid id PK  uuid user_id FK  text endpoint UK "https push endpoint"  text p256dh  text auth  timestamptz created_at }
  DAILY_ACTIVITY {
    date day PK "Africa/Johannesburg day"
    text kind PK "account | guest"
    text who PK "sha256(kind | user id or browser key); never an id, email or IP"
  }
```

`daily_activity` has no foreign keys on purpose: it can't be joined back to an account or a page. Rows older than 400 days are dropped.

### Who can read and write (row-level security)

| Table | Guests (anon) | Signed-in | Notes |
|---|---|---|---|
| birthdays | via `get_birthday_page` only | own rows; admins only while reported | owner and moderation fields guarded by a trigger |
| wishes | insert while open; read after reveal | owner manages | rate-limited by trigger |
| media | read (public pages, **not hidden**) | owner manages, sees hidden ones | files in the `birthday-media` bucket, folder = page id; delete removes the file too |
| page_reports | via `report_page` | — | admins via `admin_reports` / `moderate_page` |
| saved_birthdays | — | own rows only | unique per person + day |
| notification_prefs | — | own row only | |
| page_alert_prefs | — | rows for own pages | deleted with the page |
| guest_reminders | via `remind_me` / `forget_me` | via the same functions | no direct read by anyone; server job only |
| reminder_log | — | — | server job only |
| push_subscriptions | — | read own rows; write via `push_on` / `push_off` | an endpoint moves to whoever signs in on that browser; the daily job reads all with the service role |
| page_transfers | — | only via `create_page_transfer`, `cancel_page_transfer`, `peek_page_transfer`, `accept_page_transfer`, `undo_page_transfer`, `my_transfers` | no direct read or write by anyone; one pending per page; 5 links per page per day |
| owner_notices | — | read own unread rows; `dismiss_notice` (OK) | written by moderation and transfer functions; shown in **Alerts** only (not on Home) |
| page_viewers | — | read own rows; `my_view_pages`, `view_only_owner`, `leave_view_only` | written only by accept and undo |
| daily_activity | via `touch_activity` (signed in, counts yourself) and `record_view` only | admins read daily totals via `admin_daily_active` (never rows) | no direct read or write by anyone; one-way codes only; 50,000 guests a day at most |
| billing_prices, billing_settings | read (to show prices) | read; admins change via `admin_set_pricing` (checked and logged) | v0.20.5 |
| billing_price_changes | — | admins read | written only by `admin_set_pricing` |
| billing_checkouts | — | read own rows (history) | written only by the server (service role) |
| subscriptions | — | read own row, safe columns only (no Paystack codes or tokens) | written only by the server after a verified payment or a signed webhook |
| billing_events, billing_provider_plans | — | — | server only |
| page_views | via `record_view` only | owners read counts via `my_page_views` (never rows) | no direct read or write by anyone; salted with the page id so devices can't be followed across pages |

## UML: app structure (v0.17.0, transfer added in v0.19.0, payments in v0.20.5)

```mermaid
classDiagram
  direction LR
  class AppShell { +tab +title +DashMenu() }
  class NotchMenu { +items: MenuItem[] +active +SubMenu() +SubItem() }
  class DashMenu { Home · Calendar · New event · Alerts · Account }
  class OwnerMenu { Home · Live · Customize · Invite · More }
  class Controls { guest dock (unchanged) }
  class BirthdayShell { +PageMenu() }
  class HomeScreen { Events | Memories · search · week strip · EventCard · ViewsRow }
  class ViewsSheet { guests · new today · wishes · 7-day bars }
  class device_ts { traits() recordView() }
  class push_ts { deviceOn() deviceOff() guestRemind() dueToAsk() claimCard() }
  class NotifyPrompt { owner card · every 5 days until on }
  class GuestRemindCard { guest card on pages they wished on }
  class InstallPrompt { asked once per device }
  class NewEventForm { search saved · name · birthday · theme · create }
  class CalendarPage { month grid · Coming up · BirthdaySheet }
  class AlertsPage { Alerts | Schedules · notices with OK · Undo on a transfer (undo_page_transfer) }
  class TransferSheet { email · keep a view-only copy? · link + how-to note · Copy / Share · Cancel }
  class TransferLinkPage { /t/secret · sign in · preview · Accept · wrong account }
  class ViewOnlyCard { Home card tagged View only · Remove from my account }
  class ViewOnlyBar { on the page: View only · owned by … }
  class AccountPage { profile · NotifySheet · Plan & billing fold · admin · log out }
  class PlanBilling { Free usage · Pro / Pro Plus cards · PaySheet · upgrade · card · stop renewing · refund · history }
  class BillingReturnPage { /account/return · Activating… → You're on … }
  class AdminPricing { local + global prices · upgrade % · rand rates · history }
  class plans_ts { regionFromTimeZone() quote() money() PAGE_LIMIT VIDEO_SECONDS }
  class billing_api { /api/billing/checkout · confirm · manage · webhook/paystack · /api/cron/billing }
  class Sheets { DetailsSheet · ThemeSheet · MediaSheet · WishesSheet · WishComposer · ShareSheet }
  class data_ts { useMyPages() (pages + view-only pages + transfers + notices) useAlertCount() alertIds() pageStatus() }
  class saved_ts { useSaved() usePrefs() loadSaved() loadPrefs() }
  class reminders_ts { nextDate() dueStep() scheduleLabel() icsFor() }
  AppShell --> DashMenu
  DashMenu --|> NotchMenu
  OwnerMenu --|> NotchMenu
  BirthdayShell --> OwnerMenu : owner / acting admin
  BirthdayShell --> Controls : guest
  OwnerMenu --> Sheets
  OwnerMenu --> TransferSheet : More › Transfer page
  HomeScreen --> ViewOnlyCard
  BirthdayShell --> ViewOnlyBar : view-only guest
  TransferLinkPage --> data_ts
  HomeScreen --> data_ts
  HomeScreen --> ViewsSheet
  BirthdayShell --> device_ts : on load
  BirthdayShell --> GuestRemindCard : guest
  AppShell --> InstallPrompt
  AppShell --> NotifyPrompt
  NotifyPrompt --> push_ts
  GuestRemindCard --> push_ts
  AccountPage --> push_ts : device switch
  CalendarPage --> saved_ts
  AlertsPage --> saved_ts
  AlertsPage --> data_ts
  AccountPage --> saved_ts
  NewEventForm --> saved_ts
  NewEventForm --> PlanBilling : PLAN_LIMIT › See plans
  AccountPage --> PlanBilling
  PlanBilling --> plans_ts
  PlanBilling --> billing_api : checkout · manage
  BillingReturnPage --> billing_api : confirm
  AdminPricing --> plans_ts
  saved_ts --> reminders_ts
  data_ts --> reminders_ts
```

## UML: when a reminder shows (sequence)

```mermaid
sequenceDiagram
  actor U as Owner
  participant A as App (Alerts / Home badge)
  participant DB as Supabase (RLS)
  U->>A: opens the app
  A->>DB: saved_birthdays, notification_prefs, own birthdays, owner_notices
  DB-->>A: only this user's rows
  A->>A: reminders.ts: days left → dueStep(schedule)
  A-->>U: badge count of unseen · Alerts list with Create page / Invite / Open
  U->>A: Create page
  A->>A: New event, pre-filled from the saved birthday
```

## UML: a guest asks to be reminded (sequence)

```mermaid
sequenceDiagram
  actor G as Guest (no login)
  participant P as Birthday page
  participant SW as Browser push service
  participant DB as Supabase
  participant J as Reminder job (server)
  G->>P: leaves a wish, taps Remind me
  P->>SW: ask permission, subscribe (VAPID public key)
  SW-->>P: endpoint + keys
  P->>DB: rpc remind_me(slug, endpoint, keys)
  DB-->>P: ok | closed | limit
  J->>DB: pages that opened today / reached Memories (service role)
  J->>SW: push "Wishes are open" and later "Memories are here"
  J->>DB: mark sent_open_at / sent_memories_at
```

## UML: a guest's view is counted once per device (sequence, v0.17.0-dev.9)

```mermaid
sequenceDiagram
  participant G as Guest's browser (normal or private window)
  participant P as /b/slug (BirthdayProvider)
  participant DB as Supabase: record_view()
  participant O as Owner's Home
  G->>P: open the page
  P->>P: once per browser session (sessionStorage)
  P->>P: traits = sha256(browser, screen, time zone, languages, GPU, cores)
  P->>P: local = sha256(random id in localStorage · new in each private window)
  P->>DB: record_view(slug, traits, local)
  DB->>DB: owner signed in? → "owner" (not counted)
  DB->>DB: device = sha256(page id + traits + network address) · local_key = sha256(page id + local)
  alt a row matches device OR local_key
    DB-->>P: "seen" (refresh last_at · same device, any window or network)
  else no match (cap: 5,000 a page, 300 new a day)
    DB-->>P: "counted" (new row)
  end
  O->>DB: my_page_views()
  DB-->>O: per page: guests, new today, new per day × 7 (page's time zone)
```

Matching rules: a private window has no stored id but shares traits and network with the normal window, so it matches on `device`. The same phone on another network keeps its stored id, so it matches on `local_key`. Limits: two identical phones on the same Wi-Fi can count as one, and a private window on a different network from any earlier visit counts as new.

## UML: gentle prompts and notifications (sequence, v0.17.0-dev.10)

```mermaid
sequenceDiagram
  participant U as Owner's browser
  participant G as Guest's browser
  participant DB as Supabase
  participant J as Daily job (09:00)
  Note over U: Max one card per visit
  U->>U: visit 1: "Add to Home Screen" (only if not installed · asked once per device)
  U->>U: a later visit: "Never miss a birthday" (every 5 days until on)
  U->>DB: Turn on → push_on(endpoint, keys)
  G->>G: left a wish here earlier, page not in Memories yet
  G->>G: "See your wish on the big day" (every 5 days until on)
  G->>DB: Notify me → remind_me(slug, endpoint, keys)
  J->>DB: read push_subscriptions, saved birthdays, pages, prefs (service role)
  J-->>U: one notification a day per person (same items as the email)
  J-->>G: big day (wishes open) · Memories (48 h later)
```

## UML: hide, show or delete (sequence, v0.18.0-dev.5)

```mermaid
sequenceDiagram
  participant O as Owner (Customize › Photos & videos / Wishes)
  participant UI as Pop-up (⋯ menu)
  participant DB as Supabase
  participant G as Guests
  O->>UI: Hide from the page
  UI->>DB: update media/wishes set hidden = true
  DB-->>G: public read rules skip hidden rows (page, balloons, slideshow, Memories)
  UI-->>O: tagged "Hidden" · note with Undo (sets hidden = false)
  O->>UI: Delete for good
  UI-->>O: gone from the list · note with Undo (6 s)
  alt no Undo, or the pop-up closes
    UI->>DB: delete row (+ storage file for media)
  else Undo
    UI-->>O: back in the list, nothing deleted
  end
```

## UML: page transfer (sequence, v0.19.0-dev.1)

```mermaid
sequenceDiagram
  participant A as Owner (page › More › Transfer page)
  participant DB as Supabase
  participant B as New owner (opens /t/secret)
  A->>DB: create_page_transfer(page, email, keep_copy)
  DB-->>A: secret (shown once) · only sha256(secret) stored · expires in 24 h
  A-->>B: shares link + how-to note (WhatsApp, text… never sent by Wish Well)
  B->>DB: peek_page_transfer(secret)
  alt signed in with that verified email
    DB-->>B: page preview (name, date, counts)
    B->>DB: accept_page_transfer(secret)
    DB->>DB: owner_id := B (guard allows it only here) · A → page_viewers if keep_copy
    DB-->>B: It's yours now · Alert "…’s page is yours now" (OK)
    DB-->>A: Alert "…’s page was transferred" (OK · Undo, transfer_id set)
  else another account
    DB-->>B: "not for this account" (masked email, no page details)
  end
  alt A taps Undo in Alerts (within 24 h)
    A->>DB: undo_page_transfer(id)
    DB->>DB: owner_id := A · B → page_viewers · A's transfer alert cleared
    DB-->>B: Alert "…’s page went back" (OK only: B can't undo)
  else A taps OK
    A->>DB: dismiss_notice (moves to Viewed · Undo gone from Alerts)
  end
```

## UML: daily active users (sequence, v0.20.0-dev.5)

```mermaid
sequenceDiagram
  participant A as Signed-in app (AppShell)
  participant G as Guest on /b/slug
  participant DB as Supabase
  participant AD as Admin › Accounts
  A->>A: once a day per browser (localStorage ww:active-day)
  A->>DB: touch_activity()
  DB->>DB: note_activity('account', user id) → insert (day, 'account', sha256) on conflict do nothing
  G->>DB: record_view(slug, traits, local)
  DB->>DB: note_activity('guest', local or traits + network) (signed in → 'account')
  AD->>DB: admin_daily_active(7 | 30 | 90)
  DB->>DB: is_admin()? else "Not allowed"
  DB-->>AD: [{t, accounts, guests}] for every day, zeros included
```

## UML: paying for a plan (sequence, v0.20.5-dev.2)

```mermaid
sequenceDiagram
  participant U as Person (Account › Plan & billing)
  participant A as Wish Well server (/api/billing)
  participant D as Database
  participant P as Paystack
  U->>A: checkout {tier, mode, tz} + sign-in token
  A->>D: region from time zone, price, upgrade %, rand rate
  A->>D: billing_checkouts (pending, amount set by the server)
  A->>P: initialize (rand amount, plan code if it renews by card)
  P-->>U: Paystack's secure page
  U->>P: pays (card, Capitec Pay or EFT)
  P-->>U: back to /account/return
  U->>A: confirm {reference}
  A->>P: verify(reference)
  A->>D: amount and currency match? → paid, subscription, account plan, notice
  P->>A: webhook charge.success (signed, from Paystack's addresses)
  A->>D: stored once · same activation (does nothing the second time)
  P->>A: subscription.create / invoice.payment_failed / renewal charge / disable
  A->>D: link, past due, add a year, or stop renewing
  Note over A,D: Daily job: plans past their end (+7 days if a renewal failed) go back to Free · one-year plans get reminders 30 and 7 days before.
```

## UML: billing code (classes, v0.20.5-dev.2)

The billing core doesn't depend on Paystack: a second provider (e.g. Paddle for USD, GBP and EUR) is another adapter with the same functions.

```mermaid
classDiagram
  direction LR
  class plans_ts {
    <<shared, no secrets>>
    +Tier free|pro|pro_plus
    +Region za|us|uk|eu|row
    +regionFromTimeZone(tz) Region
    +quote(prices, settings, region, tier, kind) Quote
    +zarCents(amount, currency, settings) int
    +money(amount, currency) string
  }
  class server_ts {
    <<server-only>>
    +admin() service-role client
    +userFrom(request) User
    +startCheckout(user, body, origin) url
    +activate(reference, transaction) activated|already|mismatch
    +confirm(user, reference)
    +handleEvent(raw, key)
    +manage(user, card|cancel|refund)
    +expire(now) count
  }
  class paystack_ts {
    <<server-only adapter>>
    +initialize() authorization_url
    +verify(reference)
    +createPlan() plan_code
    +createSubscription()
    +manageLink(code)
    +disableSubscription(code, token)
    +refund(reference)
    +verifySignature(raw, headers) bool
  }
  class route_ts {
    <<server-only>>
    +billingRoute() same-site Origin · sign-in token · 4 KB body
  }
  class CheckoutRoute { POST /api/billing/checkout }
  class ConfirmRoute { POST /api/billing/confirm }
  class ManageRoute { POST /api/billing/manage }
  class WebhookRoute { POST /api/billing/webhook/paystack · IP list · signature · 64 KB }
  class CronRoute { GET /api/cron/billing · CRON_SECRET }
  class Database { billing_prices · billing_settings · billing_checkouts · subscriptions · billing_events · account_plans · owner_notices }
  CheckoutRoute --> route_ts
  ConfirmRoute --> route_ts
  ManageRoute --> route_ts
  route_ts --> server_ts
  WebhookRoute --> paystack_ts : verifySignature
  WebhookRoute --> server_ts : handleEvent
  CronRoute --> server_ts : expire
  server_ts --> plans_ts : quote
  server_ts --> paystack_ts
  server_ts --> Database : service role
```

## UML: a paid plan's status (state, v0.20.5-dev.2)

`account_plans.tier` follows the subscription: Pro or Pro Plus while it's live, Free after it ends or is refunded.

```mermaid
stateDiagram-v2
  [*] --> Free
  Free --> active : verified payment (charge.success or confirm)
  active --> active : renewal (+1 year) · upgrade Pro→Pro Plus (same end date) · refund of an upgrade (back to Pro)
  active --> past_due : invoice.payment_failed
  past_due --> active : renewal charge succeeds
  past_due --> expired : 7 days after the end date (daily job)
  active --> non_renewing : subscription.not_renew
  active --> cancelled : Stop renewing · subscription.disable
  non_renewing --> expired : end date passes
  cancelled --> expired : end date passes
  active --> expired : one-year plan ends (reminders 30 and 7 days before)
  active --> refunded : Refund within 7 days (new plan)
  expired --> Free
  refunded --> Free
  expired --> active : pays again
```
