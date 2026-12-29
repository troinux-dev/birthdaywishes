# Security scanning

Every change is scanned before it reaches the dev site (`develop`) and again before production (`main`), so a release can't quietly open a way to anyone's data.

## When it runs

| When | Where | Blocks |
|---|---|---|
| Every pull request into `develop` or `main` | GitHub Actions **Security** workflow | the merge, if any job fails |
| Every push to `develop` (DEV release) and `main` (PRD release) | same workflow | flags the release straight away |
| Every Monday 06:17 SAST | same workflow | catches new advisories in packages we already use |
| Every release (DEV and PRD) | Supabase **security advisors** for that project, run as part of the release checklist | the release, until any new notice is understood |
| Always | GitHub secret scanning + push protection | a push that contains a known secret format |

## The jobs

1. **App guards**: `scripts/security/check.sh --bundle`, after a production build. Checks specific to Wish Well:
   - server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`, `RESEND_API_KEY`, `CRON_SECRET`, …) are read only in `app/api/`;
   - no secret gets a `NEXT_PUBLIC_` (browser) name;
   - committed `.env` files hold only public values, and no `.env.local` is committed;
   - no secret-shaped strings (service-role tokens, `sb_secret_…`, private keys, Resend or Google secrets) are in the repo;
   - every table in `supabase/schema.sql` has row-level security, and every `SECURITY DEFINER` function pins its `search_path`;
   - `anon` has no direct write grants;
   - `dangerouslySetInnerHTML` / `eval` only where reviewed (a `safe:` comment with the reason on the line above);
   - the built browser bundle (`.next/static`) contains no secret or secret name.
2. **Dependencies**: `npm audit`. High or critical in production packages fails, and critical in any package fails.
3. **New dependencies** (pull requests): GitHub dependency review fails if a PR adds a package with a high-severity advisory (runs only while the repo is public).
   **New dependencies (OSV)**, free and working on a private repo too: Google OSV-Scanner scans the PR and its base. It fails on any known vulnerability the PR adds, or on a new package under GPL/AGPL/SSPL/BUSL/Commons-Clause or with no licence (`scripts/security/osv-compare.mjs`). #120
4. **Secrets**: gitleaks over the **whole git history** with `.gitleaks.toml`. The only allowed match is the Supabase *publishable* key, which is public by design.
5. **Code scanning**: GitHub CodeQL, `security-extended` queries for TypeScript (injection, XSS, open redirects, unsafe data flows). Runs only while the repo is public (its licence needs a paid plan for private code).
   **Code scanning (Semgrep)**, free on private code: Semgrep Community Edition with the JavaScript, TypeScript, React, Next.js, OWASP Top 10 and secrets rules. Any high-severity finding fails. On its first run it found a shell-injection pattern in `release.yml`, now fixed. #120

## Input protection (#122)

How every way in is protected; keep these true when adding features.

| Way in | Protection |
|---|---|
| **Database queries** | The app never writes SQL. It uses Supabase's API, which sends values separately from queries, and typed RPC arguments. No database function runs `EXECUTE` with user text, and the only `execute format()` is one-off setup over fixed table names. So SQL injection has no way in. |
| **Database rules** | Row-level security on every table. Every `SECURITY DEFINER` function pins `search_path`. Triggers stop owners setting owner, slug or moderation fields. |
| **Free text** (names, wishes, messages) | Each column has a length or format check in the database, so the browser can't be bypassed. |
| **Fixed choices** (theme, colour, kind, status, plan, reason) | `CHECK (x IN (...))` lists. |
| **Time zones** | Pages and notification settings accept only real time zones (`pg_timezone_names`), at most 64 characters. |
| **Uploads** | The storage bucket accepts only JPEG, PNG, WebP, GIF, HEIC/HEIF, AVIF, MP4, MOV and WebM, up to 50 MB; never SVG, which can carry script. `media.path` must be `<its page id>/(images|videos)/<uuid>.<ext>`. |
| **Showing text** | React escapes everything. The one `dangerouslySetInnerHTML` inserts only built-in theme SVG. Emails escape every value. |
| **Browser headers** | `frame-ancestors 'none'` and `X-Frame-Options: DENY` (no clickjacking), `nosniff`, HSTS, a strict referrer, camera, microphone and location off, `object-src 'none'`, `base-uri 'self'`. |
| **Server routes** | The only one, `/api/cron/reminders`, needs `CRON_SECRET`. |

## Release checklist (DEV and PRD)

- [ ] Security workflow green on the PR.
- [ ] Database change? Applied to that environment's Supabase project first, then checked by role (a guest can't read what they shouldn't, the owner can) and by row counts before and after.
- [ ] Supabase security advisors for that project: no new warnings beyond the known, intended notices (tables reached only through functions).
- [ ] No new server secret without a server-only name, set in Vercel and never committed.

## If a check fails

Fix it on the branch; don't skip or weaken the check. If a finding is a false positive, narrow the rule (for example the gitleaks allowlist, or a reviewed `safe:` comment) in the same PR, and say why in the PR description.

## Proven to catch

Before switching it on, each job was tested against planted problems: a table without row-level security, a service-role key read in browser code, a definer function without `search_path`, and Resend and Supabase secret keys in a committed `.env`. All were caught, and the real repository passes.
