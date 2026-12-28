<img src="public/brand/wishwell-logo.svg" alt="" width="72" height="72">

# Wish Well

*Make someone’s whole day.* (Formerly “Birthday Wishes”; the repository keeps its old name.)

A fullscreen birthday site for each person, built with Next.js and Supabase and running on Vercel: https://wishwellhq.vercel.app (soon https://wishwellhq.co)

![Wish Well: Sky Sprint celebrate page and slideshow (top), Sunset Pop celebrate page and the Customize panel with the theme picker (bottom)](docs/images/themes-preview.jpg)

<sub>Top: **Sky Sprint** theme, the celebrate page and a wish in the slideshow. Bottom: **Sunset Pop** celebrate page, and the **Customize** panel with the theme picker.</sub>

Each birthday gets its own link, made from the **date of birth (yyyyMMdd) + first name**:

| Where | Link |
|---|---|
| Always works | `https://<your-domain>/b/19861210thandeka` |
| With your own domain + wildcard DNS | `https://19861210thandeka.<your-domain>` |

Every birthday site has two pages:
1. **Celebrate:** "Happy Birthday [Name Surname]" and "Here's to [Age] years…", with balloons, bunting and confetti. Uploaded photos float inside some balloons.
2. **Slideshow:** a fullscreen slideshow of the messages, photos and videos.

**Each page has three phases.** They use midnight in the time zone of the admin who created the page:

| Phase | When | What visitors see |
|---|---|---|
| **Countdown** | Before the celebration day | Name, age and a days/hours/minutes countdown (a live clock on the last day). Visitors can leave wishes, but the wishes stay sealed. |
| **Celebration** | From midnight on the day, for 48 hours | The celebrate page and slideshow. Sealed wishes appear, and visitors can add more wishes and react. |
| **Memories** | After 48 hours | Wishes are closed. Visitors can still view and react to everything, and admins can still edit. |

The celebration day defaults to the next birthday. Admins can change it, and can preview the reveal, under **Customize → Countdown & reveal**.

**Themes.** Pick one of 44 party themes from a dropdown, with a live preview on TV and phone. A theme changes only the look; the page's details never change. You can switch at any time until the page reaches Memories, and open screens update straight away. To add or edit a theme, change `scripts/themes/data.py` (and its drawings in `themes.py`), run `npm run themes`, and add the new id to `birthdays_theme_check` in `supabase/schema.sql`.

The age is worked out from the date of birth. **Visitors don't log in.** Anyone can create an account (email + password with a verification email, or Google) and then create, edit and delete **their own** pages. Admins (`public.admins`) can manage every page. Ownership is enforced by Row Level Security, not only by the screens.

**Brand.** The name, tagline and contact email live in `lib/brand.ts` (contact comes from `NEXT_PUBLIC_CONTACT_EMAIL` in `.env.production`). Logo files are in `public/brand/` (the 120 px square is for Google's Branding page). `/privacy` and `/terms` are the pages Google verification asks for.

**Accounts work on any host.** The app reads its sign-in options from Supabase when it loads (`/auth/v1/settings`), so switching Google on or off in Supabase shows or hides the button with no build setting, and verification and Google links return to whatever address the app is running on.

---

## Supabase

The schema in `supabase/schema.sql` is **already applied** to the project `viwuuyrcbmnqbzfysjgq`, with one sample birthday (`19961210amara`).
Re-running the file is safe.

You still need to do this once in the Supabase dashboard:

1. **Make yourself an admin.** Sign up in the app, then in the SQL Editor run:
   ```sql
   insert into public.admins (email) values ('you@example.com');
   ```
2. **Sign-ups.** In **Authentication → Sign In / Providers → Email**, keep *Allow new users to sign up* and *Confirm email* on.
3. **Email sender.** Add your own SMTP under **Authentication → Emails → SMTP Settings** (the built-in sender only reaches team members), and paste `supabase/templates/confirm-signup.html` into the *Confirm signup* template.
4. **Set the URLs.** In **Authentication → URL Configuration**, set the Site URL to the app's address and add every address the app runs on to Redirect URLs as `https://<host>/**` (plus `http://localhost:3000/**` for local development). When the app moves host, add the new address here and in Google's authorized origins.

The publishable key in `.env.production` is public by design, and Row Level Security protects the data.
**Never** commit the `service_role` / secret key.

## Hostinger (Node.js web app)

Production currently runs on **Vercel** (https://birthdaywishes-tan.vercel.app), deployed automatically from `main`. The Hostinger setup below is kept for reference.

| Setting | Value |
|---|---|
| Source | GitHub → `troinux-dev/birthdaywishes`, branch `main` (auto-deploys on every push) |
| Framework / app type | Next.js (`next`) |
| Node.js version | 22 (20.9 or newer is required) |
| Root directory | `/` (package.json is at the top level) |
| Package manager | npm |
| Build script | `build` |
| Output directory | `.next` |
| Entry file | not used for Next.js |
| Environment variables | none needed: the public Supabase URL and key are in `.env.production`. Set them in hPanel only to override. |

How it runs: Hostinger turns on Next.js `output: "standalone"` itself by wrapping `next.config.ts`
(keep that file a plain object export, not a function), builds, and starts the standalone server.
The share-image fonts live in `assets/og-fonts/` and are traced into the standalone build.
Tested locally with the same setup (production `npm ci`, standalone build, `node .next/standalone/server.js`).

First-time setup in hPanel: **Websites → birthdaywishes.bonhanegroup.com → Manage → Advanced → Git →
Connect GitHub** (install the Hostinger GitHub App on this repo). After the app is running, remove the
placeholder `default.php` from the site's files if it's still there.

### Subdomains per birthday (optional, needs your own domain)

1. Connect your own domain to the Hostinger app.
2. Add a wildcard DNS record `*` that points to the same place as the main domain. If hPanel doesn't allow a wildcard for Node.js apps, add a subdomain per birthday instead.
3. Set `NEXT_PUBLIC_ROOT_DOMAIN=birthdaywishes.bonhanegroup.com` (in `.env.production` or hPanel) and redeploy.
   The dashboard then shows `19861210thandeka.yourdomain.com` links.
   `proxy.ts` routes `19861210thandeka.yourdomain.com/…` to `/b/19861210thandeka/…`.

Until then, links look like `https://birthdaywishes.bonhanegroup.com/b/19861210thandeka`.

## Using it

- Open the main domain and sign in to see the dashboard, where you can create a birthday (first name, surname, date of birth) and copy its link.
- **Open & edit** opens that person's site with the Customize panel (`E`). There you can edit details, upload photos and videos (≤ 50 MB, videos ≤ 60 s) and add messages.
- Open screens pick up new messages and photos live, and name or date changes within 30 seconds.
- Shortcuts: `F` fullscreen · `→` start the slideshow · `←`/`→` previous/next slide · `Space` pause. The controls hide after 3 seconds.

## Local development

```bash
cp .env.production .env.local
npm install
npm run dev
# http://localhost:3000                       → dashboard
# http://localhost:3000/b/19961210amara       → sample birthday
# http://19961210amara.localhost:3000         → same, via subdomain
```

## Main domain (moving hosts)

The app's addresses are settings, not code. They live in `.env.production` and are read in `lib/site.ts`:

- `NEXT_PUBLIC_SITE_DOMAIN`: the main address, now `wishwellhq.vercel.app`, then `wishwellhq.co`.
  - Sign-in, verification, Google and share links use it.
  - Google's sign-in screen shows it.
- `NEXT_PUBLIC_OLD_HOSTS`: addresses that forward to the main one, keeping the path (308). Now `birthdaywishes-tan.vercel.app`.
- `NEXT_PUBLIC_ROOT_DOMAIN`: only for birthday subdomains (`<slug>.<domain>`), which need wildcard DNS. Leave it empty until then.

**Moving to wishwellhq.co:**
1. Connect the domain.
2. Set `NEXT_PUBLIC_SITE_DOMAIN=wishwellhq.co`.
3. Add `wishwellhq.vercel.app` to `NEXT_PUBLIC_OLD_HOSTS`.
4. Add `https://wishwellhq.co` in Supabase (**URL Configuration**: Site URL and `https://wishwellhq.co/**`) and in Google Cloud (**Authorized JavaScript origins**).

## Google sign-in

1. In Google Cloud Console, create a **Web application** OAuth client with the redirect URI `https://viwuuyrcbmnqbzfysjgq.supabase.co/auth/v1/callback` and the app's address under authorized JavaScript origins.
2. In Supabase, go to **Authentication → Sign In / Providers → Google**, enable it and paste the client ID and secret.

That's all: the button appears by itself. There's no environment variable to set.

## Versions & changelog

Every merged pull request is a version. It's tagged `vX.Y.Z`, has a GitHub Release, and gets an entry in
[`CHANGELOG.md`](CHANGELOG.md) covering its features and why they matter. A new feature bumps the minor version,
and a fix or housekeeping change bumps the patch version. The version in `package.json` is shown in the Customize panel.

### How a change reaches production

Nothing goes straight to production. Every change lands on **`develop`** first, deploys to the **dev site** (https://wishwell-dev.vercel.app, its own database) for **user acceptance testing (UAT)**, and only reaches **`main`** (production, https://wishwellhq.vercel.app) after the owner has tested it and said go, with no bugs open. Every pull request and every release to either branch also passes the **Security** checks.

Every pull request description needs **visuals**: design artboards for UI work, or an end-to-end diagram when there's no UI. The **PR visuals** check fails without them. The **Changelog** check fails unless the version is bumped (`x.y.z-dev.N` on `develop`, `x.y.z` on `main`) and `CHANGELOG.md` has both an entry and a Summary-table row linking the PR. Tags and releases are created by the **Release** GitHub Action, never by hand: pre-releases from `develop`, releases from `main`.

```mermaid
flowchart TD
    A["Feature / fix branch<br/>design first (canvas board)"] --> B["PR → develop<br/>version x.y.z-dev.N · CHANGELOG · visuals"]
    B --> C{"Checks<br/>Visuals · Changelog · Vercel preview<br/>🔒 Security: guards · npm audit · gitleaks · CodeQL"}
    C -- fail --> A
    C -- pass --> D["Self-review → squash-merge to develop<br/>dev database migrations applied first"]
    D --> E["DEV deploy: wishwell-dev.vercel.app<br/>🔒 Security re-runs on develop · pre-release vX.Y.Z-dev.N"]
    E --> F{"UAT on the dev site<br/>owner tests"}
    F -- "bug found" --> A
    F -- "no bugs + owner says go" --> G["Draft release PR develop → main<br/>version x.y.z · all changes since the last release"]
    G --> H{"Checks + 🔒 Security<br/>Supabase security advisors on production"}
    H -- fail --> A
    H -- pass --> I["Apply production database migrations<br/>verify rules + row counts before/after"]
    I --> J["Merge to main"]
    J --> K["PRD deploy: wishwellhq.vercel.app<br/>🔒 Security re-runs on main"]
    J --> L["Release action: tag vX.Y.Z + GitHub Release<br/>notes from CHANGELOG"]
    W["Weekly 🔒 Security scan<br/>(new advisories in unchanged code)"] -.-> E
    W -.-> K
```

#### Security checks (`.github/workflows/security.yml`)

| Job | What it stops |
|---|---|
| **App guards** (`scripts/security/check.sh --bundle`) | Server secrets (service-role key, VAPID private key, Resend key, cron secret) read outside `app/api/`, or given a `NEXT_PUBLIC_` name; non-public values in committed `.env` files; secret-shaped strings in the repo; tables without row-level security; `SECURITY DEFINER` functions without a fixed `search_path`; direct write grants to `anon`; unreviewed `dangerouslySetInnerHTML` / `eval`; any secret in the built browser bundle |
| **Dependencies** | Known high/critical vulnerabilities in production packages, critical in any package (`npm audit`) |
| **New dependencies** | PRs that add a package with a high-severity advisory |
| **Secrets** (gitleaks, whole history) | Keys, tokens and passwords committed anywhere, ever. Only the Supabase *publishable* key is allowed (public by design) |
| **Code scanning** (CodeQL, security-extended) | Injection, XSS, open redirects, unsafe data flows in TypeScript |
| **Supabase advisors** (at each release, by the release checklist) | Database security notices on the dev and production projects (RLS, exposed functions, auth settings) |

GitHub's own secret scanning and push protection are also on for the repository. Details: [docs/process/security.md](docs/process/security.md).

## Layout

```
app/page.tsx                    Dashboard (sign in, create/list/delete birthdays)
app/b/[slug]/layout.tsx         Loads one birthday; 404 card if the link is wrong
app/b/[slug]/page.tsx           Page 1: celebration
app/b/[slug]/wishes/page.tsx    Page 2: slideshow
proxy.ts                        Subdomain → /b/<slug> routing
components/AuthProvider.tsx     Session, admin + owner checks, sign-up / sign-in / verify screens
components/BirthdayProvider.tsx Data for one birthday (Supabase + realtime)
components/Editor.tsx           Customize panel
supabase/schema.sql             Tables, RLS, slug trigger, storage bucket
```
