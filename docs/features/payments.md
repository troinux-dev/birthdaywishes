# Payments phase 1: Paystack plans (v0.20.5-dev.2)

Item [#130](https://github.com/troinux-dev/birthdaywishes/issues/130) · decisions in [#124](https://github.com/troinux-dev/birthdaywishes/issues/124) · design board 35 (page "menu").

## Why
Wish Well needs income to cover the domain and servers (about R3,800 a year now, more on paid hosting). Paid plans keep memories forever and lift page limits, while everything made before launch stays free.

## Plans

| | Free | Pro | Pro Plus |
|---|---|---|---|
| Price (South Africa) | R0 | R47 / year | R97 / year |
| Photos and videos kept | 30 days after the celebration | Forever | Forever |
| New celebration pages | 3 | 10 | Unlimited |
| Themes | Standard | + Premium (later) | + Premium (later) |
| Video length | 60 s | 60 s | 2 minutes |

- **Existing accounts:** pages made before launch are marked `legacy`. They stay free forever and don't count towards the limits.
- **Upgrade from Pro to Pro Plus:** pay the price gap less the admin's discount (50% by default, so R25 in South Africa). The upgrade covers the rest of the current year and keeps the renewal date.
- **Refund:** full refund within 7 days of paying. Refunding an upgrade puts the account back on Pro; refunding a plan puts it back on Free.
- **Ways to pay:** a card that renews every year (a Paystack plan; card only), or one year paid by card, Capitec Pay or EFT, with reminders 30 and 7 days before it ends.

## Prices and regions
Admins set the prices in Admin › Finance › Pricing:
- **Local:** South Africa, in rand.
- **Global:** United States (USD), United Kingdom (GBP), Europe (EUR) and the rest of the world (USD).
- Also the upgrade % and the rand exchange rates.

The region comes from the **time zone of the visitor's device**:
- Africa/Johannesburg → South Africa
- America/* → United States
- Europe/London → United Kingdom
- other Europe/* → Europe
- anything else → rest of the world

A South African Paystack account can only charge in rand, so a global price is charged at its rand amount, and the screen says so. A second provider that charges in other currencies (such as Paddle) can be added later as another adapter.

## User stories

| As a… | I want… | so that… |
|---|---|---|
| Free user | to see Pro and Pro Plus at my region's price and pay on a secure page | my memories are kept forever and I can make more pages |
| Payer | to choose a card that renews every year, or to pay for one year | I pay the way that suits me |
| Pro member | to upgrade to Pro Plus for a percentage of the price gap | I get unlimited pages and 2-minute videos without paying twice |
| Payer | to change my card, stop renewing, or get a refund within 7 days | I stay in control |
| Admin | to set local and global prices, the upgrade % and exchange rates, with a change history | prices fit each market without changing code |

## Requirements
**Functional**
- `POST /api/billing/checkout`: the server works out the amount from the database; whatever the browser sends is never used as a price.
- `POST /api/billing/confirm` checks with Paystack directly (`verify`).
- `POST /api/billing/webhook/paystack`: event handling for `charge.success`, renewals, `subscription.create`, `invoice.payment_failed`, `subscription.not_renew` and `subscription.disable`.
- `POST /api/billing/manage` (`card` | `cancel` | `refund`).
- `GET /api/cron/billing`, daily: expires plans past their end and sends reminders for one-year plans.
- A plan switches on only when **the amount and currency match** the checkout. Activation is idempotent, so the webhook and the return page can both run it safely.

**Security**
- Paystack keys are server-only (`PAYSTACK_SECRET_KEY`; optional `PAYSTACK_WEBHOOK_SECRET`). The security guard checks they're never in browser code.
- Webhook checks:
  - Paystack's IP addresses;
  - the HMAC SHA-512 signature (the newer timestamped header when the signing secret is set; otherwise the legacy header);
  - a 64 KB body limit;
  - each event stored once.
- Billing routes accept the same site only (Origin check), a signed-in token, and bodies of 4 KB or less.
- Database:
  - row-level security on every billing table;
  - users read only their own checkouts and the safe columns of their subscription;
  - only admins change prices, through a checked and logged function;
  - the page limit is enforced by a database trigger.

**Look and feel**
Board 35. Plan & billing sits in the Account fold, with the plan cards, the how-to-pay sheet, the return page, the paid view with the upgrade card, and the admin pricing card.

## Acceptance tests
`scripts/e2e/payments_e2e.py` (59 checks), run against a local fake Paystack.

## Out of scope (later)
- Premium themes (the list is still to be decided).
- Deleting Free memories 30 days after a celebration: it needs its own warnings and a separate item.
- Paddle or another provider for USD, GBP and EUR.
- Revenue charts in Admin › Finance.
- Live mode: Vercel Pro (commercial use), refund and terms pages, Paystack live keys.
