# Environments: production and dev

Wish Well runs as two separate copies. Each has its own Vercel project, Supabase project (database, sign-ins, photo storage) and address, so testing on dev can never change production.

| | Production | Dev |
|---|---|---|
| Address | https://wishwellhq.vercel.app | https://wishwell-dev.vercel.app |
| Git branch | `main` | `dev` |
| Vercel project | birthdaywishes | wishwell-dev |
| Supabase project | `viwuuyrcbmnqbzfysjgq` | `wishwell-dev` · `ywwyfbhryyoomgwxqber` (eu-west-1) |
| Supabase URL | https://viwuuyrcbmnqbzfysjgq.supabase.co | https://ywwyfbhryyoomgwxqber.supabase.co |
| Settings come from | `.env.production` in the repo | Environment variables in the dev Vercel project (they override `.env.production`) |
| Look | normal | pink “Dev” tag, hidden from search engines |

```mermaid
flowchart LR
  subgraph Production
    M[main] --> VP[Vercel: birthdaywishes] --> SP[(Supabase prod)]
  end
  subgraph Dev
    D[dev] --> VD[Vercel: wishwell-dev] --> SD[(Supabase wishwell-dev)]
  end
  F[feature/… PR] -->|merge| D
  D -->|release PR| M
```

## How the app knows which copy it is

`lib/site.ts` reads public settings at build time:

- `NEXT_PUBLIC_APP_ENV=dev` turns on the “Dev” tag and `noindex`, and switches off old-address forwarding and birthday subdomains.
- `NEXT_PUBLIC_SITE_DOMAIN` is the address used in share links, sign-in, email links and “Start your own Wish Well”.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pick the database.

**Safety catch:** a Vercel build of any branch other than `main` refuses production's Supabase project (`lib/supabase.ts`). Until the dev settings are in place, dev shows a short “not connected to its own database yet” message instead of using production.

These are all public values (they reach every visitor's browser). Secret keys never go in the repo or in a `NEXT_PUBLIC_` variable.

## One-time setup (owner)

### 1. Vercel: the wishwell-dev project

In **Settings → Git**, set the **Production Branch** to `dev`. Then in **Settings → Environment Variables** (Production and Preview), add:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_APP_ENV` | `dev` |
| `NEXT_PUBLIC_SITE_DOMAIN` | `wishwell-dev.vercel.app` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://ywwyfbhryyoomgwxqber.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_5m1Ycoa_JaYUHD_SZT6DEw_PlzAwCIs` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | the Google client ID (see step 3) |

Redeploy `dev` after saving.

### 2. Supabase: the wishwell-dev project

**Authentication → URL Configuration**

- **Site URL:** `https://wishwell-dev.vercel.app`
- **Redirect URLs:** `https://wishwell-dev.vercel.app/**` and `https://*-birthday-wishes1.vercel.app/**` (pull-request previews)

**Authentication → Sign In / Providers**

- Email: on, with **Confirm email** on (same as production).
- Google: on, with the client ID and client secret from step 3. You type the secret into Supabase yourself; it never goes in the repo.

**Authentication → Emails → Templates:** paste the “Confirm signup” template from `supabase/templates/` so dev emails look like production.

**Authentication → Attack Protection:** turn on leaked-password protection.

### 3. Google Cloud: sign-in on dev

Either add dev to the existing OAuth client or make a separate “Wish Well Dev” client (cleaner). On the client:

- **Authorised JavaScript origins:** `https://wishwell-dev.vercel.app`
- **Authorised redirect URIs:** `https://ywwyfbhryyoomgwxqber.supabase.co/auth/v1/callback`

### 4. Admins on dev

Dev starts with no admins. To test the admin dashboard on dev, sign up on dev, then ask for that email to be added to `public.admins` in the **dev** project.

## The database

- `supabase/schema.sql` builds the whole database from empty. The dev project was created from it at v0.17.0.
- New changes go to dev first (with the PR into `dev`), then to production just before the release PR into `main`.
- The v0.17.0 tables (`saved_birthdays`, `notification_prefs`, `page_alert_prefs`, `guest_reminders`, `reminder_log`) are on dev only until v0.17.0 is released.
