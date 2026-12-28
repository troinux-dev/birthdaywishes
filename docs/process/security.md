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
3. **New dependencies** (pull requests): fails if a PR adds a package with a high-severity advisory.
4. **Secrets**: gitleaks over the **whole git history** with `.gitleaks.toml`. The only allowed match is the Supabase *publishable* key, which is public by design.
5. **Code scanning**: GitHub CodeQL, `security-extended` queries for TypeScript (injection, XSS, open redirects, unsafe data flows). Findings appear under the repository's Security tab.

## Release checklist (DEV and PRD)

- [ ] Security workflow green on the PR.
- [ ] Database change? Applied to that environment's Supabase project first, then checked by role (a guest can't read what they shouldn't, the owner can) and by row counts before and after.
- [ ] Supabase security advisors for that project: no new warnings beyond the known, intended notices (tables reached only through functions).
- [ ] No new server secret without a server-only name, set in Vercel and never committed.

## If a check fails

Fix it on the branch; don't skip or weaken the check. If a finding is a false positive, narrow the rule (for example the gitleaks allowlist, or a reviewed `safe:` comment) in the same PR, and say why in the PR description.

## Proven to catch

Before switching it on, each job was tested against planted problems: a table without row-level security, a service-role key read in browser code, a definer function without `search_path`, and Resend and Supabase secret keys in a committed `.env`. All were caught, and the real repository passes.
