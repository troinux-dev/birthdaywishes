# Data model: ERD and UML

**Rule:** every design that changes the database updates this page (ERD + UML) in the same pull request.

Last updated: **v0.17.0** (Calendar, Alerts and reminders). New in v0.17.0 are `saved_birthdays`, `notification_prefs`, `page_alert_prefs`, `guest_reminders` and `reminder_log`, plus the functions `remind_me` and `forget_me`.

## ERD

```mermaid
erDiagram
  AUTH_USERS ||--o{ BIRTHDAYS : "owns (owner_id)"
  AUTH_USERS ||--o| ACCOUNT_PLANS : "plan"
  AUTH_USERS ||--o{ OWNER_NOTICES : "receives"
  AUTH_USERS ||--o{ SAVED_BIRTHDAYS : "saves (v0.17)"
  AUTH_USERS ||--o| NOTIFICATION_PREFS : "defaults (v0.17)"
  BIRTHDAYS ||--o{ WISHES : "collects"
  BIRTHDAYS ||--o{ MEDIA : "shows"
  BIRTHDAYS ||--o{ PAGE_REPORTS : "reported in"
  BIRTHDAYS ||--o| PAGE_ALERT_PREFS : "schedule (v0.17)"
  BIRTHDAYS ||--o{ GUEST_REMINDERS : "guests to remind (v0.17)"
  ADMINS }o..o{ AUTH_USERS : "by email"

  AUTH_USERS { uuid id PK  text email  timestamptz created_at  timestamptz last_sign_in_at }
  ADMINS { text email PK }
  BIRTHDAYS {
    uuid id PK
    text slug UK "20261225-amara-k7q2z9, never changes"
    uuid owner_id FK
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
  MEDIA { uuid id PK  uuid birthday_id FK  text kind  text path UK  text caption  boolean in_balloons  jsonb reactions }
  PAGE_REPORTS { uuid id PK  uuid birthday_id FK  text reason  text note  text email  text visitor "one-way code"  timestamptz closed_at  text outcome }
  ACCOUNT_PLANS { uuid user_id PK  text plan "free | paid"  timestamptz paid_since }
  OWNER_NOTICES { uuid id PK  uuid owner_id FK  text title  text body  text tone  timestamptz read_at }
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
```

### Who can read and write (row-level security)

| Table | Guests (anon) | Signed-in | Notes |
|---|---|---|---|
| birthdays | via `get_birthday_page` only | own rows; admins only while reported | owner and moderation fields guarded by a trigger |
| wishes | insert while open; read after reveal | owner manages | rate-limited by trigger |
| media | read (public pages) | owner manages | files in the `birthday-media` bucket, folder = page id |
| page_reports | via `report_page` | — | admins via `admin_reports` / `moderate_page` |
| saved_birthdays | — | own rows only | unique per person + day |
| notification_prefs | — | own row only | |
| page_alert_prefs | — | rows for own pages | deleted with the page |
| guest_reminders | via `remind_me` / `forget_me` | via the same functions | no direct read by anyone; server job only |
| reminder_log | — | — | server job only |

## UML: app structure (v0.17.0)

```mermaid
classDiagram
  direction LR
  class AppShell { +tab +title +DashMenu() }
  class NotchMenu { +items: MenuItem[] +active +SubMenu() +SubItem() }
  class DashMenu { Home · Calendar · New event · Alerts · Account }
  class OwnerMenu { Home · Live · Customize · Invite · More }
  class Controls { guest dock (unchanged) }
  class BirthdayShell { +PageMenu() }
  class HomeScreen { Events | Memories · search · week strip · EventCard }
  class NewEventForm { search saved · name · birthday · theme · create }
  class CalendarPage { month grid · Coming up · BirthdaySheet }
  class AlertsPage { Alerts | Schedules }
  class AccountPage { profile · NotifySheet · plan · admin · log out }
  class Sheets { DetailsSheet · ThemeSheet · MediaSheet · WishComposer · ShareSheet }
  class data_ts { useMyPages() useAlertCount() alertIds() pageStatus() }
  class saved_ts { useSaved() usePrefs() loadSaved() loadPrefs() }
  class reminders_ts { nextDate() dueStep() scheduleLabel() icsFor() }
  AppShell --> DashMenu
  DashMenu --|> NotchMenu
  OwnerMenu --|> NotchMenu
  BirthdayShell --> OwnerMenu : owner / acting admin
  BirthdayShell --> Controls : guest
  OwnerMenu --> Sheets
  HomeScreen --> data_ts
  CalendarPage --> saved_ts
  AlertsPage --> saved_ts
  AlertsPage --> data_ts
  AccountPage --> saved_ts
  NewEventForm --> saved_ts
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
  A-->>U: badge count of unseen; Alerts list with Create page / Invite / Open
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
