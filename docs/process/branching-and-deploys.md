# Branches, pull requests and deploys

Wish Well has two long-lived branches. `main` is production. `dev` is where new work is put together and tested before it reaches people.

| Branch | Deploys to | Version | Release |
|---|---|---|---|
| `main` | Production, https://wishwellhq.vercel.app | `0.x.y` | A GitHub Release, marked latest |
| `dev` | Vercel's dev preview (the `dev` branch address in the Vercel project) | `0.x.y-dev.N` | A GitHub **pre-release**, never marked latest |
| `feature/*` | A Vercel preview per pull request | — | none |

```mermaid
flowchart LR
  subgraph work [Feature work]
    F1["feature/… branch"] -->|"PR into dev · checks: Changelog, PR visuals, Vercel"| D
  end
  D["dev\n0.x.y-dev.N"] -->|"Vercel"| DP["Dev preview\n(own address, 'Dev' tag, not indexed)"]
  D -->|"Release action"| PR1["GitHub pre-release\nv0.x.y-dev.N"]
  D -->|"Release PR into main\n(set the final version 0.x.y)"| M["main\n0.x.y"]
  M -->|"Vercel"| P["Production\nwishwellhq.vercel.app"]
  M -->|"Release action"| R["GitHub release\nv0.x.y (latest)"]
```

## How a change moves

1. **Design first.** The screens are drawn on the design canvas and agreed before any code is written.
2. **Feature branch from `dev`**, named `feature/<what>`.
3. **Pull request into `dev`.** Every PR, into `dev` or `main`, needs:
   - a version bump in `package.json` and `package-lock.json` (on dev: `0.x.y-dev.N`, counting up);
   - a `CHANGELOG.md` entry linking the PR (features, database change, why it matters) and a row at the top of the Summary table;
   - design images or an end-to-end diagram in the description (the **PR visuals** check).
4. **Review and squash-merge into `dev`.** Vercel deploys the dev preview, and the Release action publishes a pre-release tag.
5. **Test on the dev preview** (phone and desktop).
6. **Release PR from `dev` into `main`** once dev is approved. It sets the final version (`0.x.y`, no `-dev`). The Release action refuses to release a `-dev` version from `main`.

## Database changes

Dev and production share one Supabase project, so on dev:

- Changes must be **additive**: new tables, new columns with defaults, new functions. Nothing that changes how production pages behave today.
- Each change is applied to Supabase **before** the code that needs it is merged, and added to `supabase/schema.sql`.
- Use test pages on dev. Anything created there is real data in the shared database.

## What makes the dev preview safe

- **Links stay on dev.** On a Vercel preview build, the app uses the preview's own address for share links, sign-in, email links and "Start your own Wish Well", instead of the production address. Nothing on dev sends people to production. (`lib/site.ts`, `IS_PREVIEW`)
- **A pink "Dev" tag** shows at the top of every page.
- **Not indexed:** preview builds tell search engines not to index them.
- **No old-address forwarding and no birthday subdomains** on previews.

## One-time setup for the dev address (owner)

So that sign-in works on the dev preview, add its address in two places:

1. **Supabase → Authentication → URL configuration → Redirect URLs:** add `https://<dev preview address>/**`.
2. **Google Cloud → Credentials → the OAuth client → Authorised JavaScript origins:** add `https://<dev preview address>`.

Until then, Google sign-in on dev falls back to the redirect flow, and email links may return to the production address.
