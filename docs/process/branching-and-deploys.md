# Branches, pull requests and deploys

Wish Well has two long-lived branches. `main` is production. `develop` is where new work is put together and tested before it reaches people.

| Branch | Deploys to | Version | Release |
|---|---|---|---|
| `main` | Production, https://wishwellhq.vercel.app | `0.x.y` | A GitHub Release, marked latest |
| `develop` | The dev Vercel project, https://wishwell-dev.vercel.app, with its own Supabase project | `0.x.y-dev.N` | A GitHub **pre-release**, never marked latest |
| `feature/*` | A Vercel preview per pull request | — | none |

```mermaid
flowchart LR
  subgraph work [Feature work]
    F1["feature/… branch"] -->|"PR into develop · checks: Changelog, PR visuals, Vercel"| D
  end
  D["develop\n0.x.y-dev.N"] -->|"Vercel"| DP["Dev preview\n(own address, 'Dev' tag, not indexed)"]
  D -->|"Release action"| PR1["GitHub pre-release\nv0.x.y-dev.N"]
  D -->|"Release PR into main\n(set the final version 0.x.y)"| M["main\n0.x.y"]
  M -->|"Vercel"| P["Production\nwishwellhq.vercel.app"]
  M -->|"Release action"| R["GitHub release\nv0.x.y (latest)"]
```

## How a change moves

1. **Design first.** The screens are drawn on the design canvas and agreed before any code is written.
2. **Feature branch from `develop`**, named `feature/<what>`.
3. **Pull request into `develop`.** Every PR, into `develop` or `main`, needs:
   - a version bump in `package.json` and `package-lock.json` (on dev: `0.x.y-dev.N`, counting up);
   - a `CHANGELOG.md` entry linking the PR (features, database change, why it matters) and a row at the top of the Summary table;
   - design images or an end-to-end diagram in the description (the **PR visuals** check).
4. **Review and squash-merge into `develop`.** Vercel deploys the dev preview, and the Release action publishes a pre-release tag.
5. **Test on the dev preview** (phone and desktop).
6. **Release PR from `develop` into `main`** once dev is approved. It sets the final version (`0.x.y`, no `-dev`). The Release action refuses to release a `-dev` version from `main`.

## Database changes

Dev and production have **separate Supabase projects** (see [environments.md](environments.md)):

| | Supabase project | Used by |
|---|---|---|
| Production | `viwuuyrcbmnqbzfysjgq` | https://wishwellhq.vercel.app |
| Dev | `wishwell-dev` · `ywwyfbhryyoomgwxqber` | https://wishwell-dev.vercel.app |

- A database change is applied to the **dev** project first, with the feature PR into `develop`, and added to `supabase/schema.sql`.
- It reaches the **production** project only in the release step: applied there **before** the release PR from `develop` merges into `main`.
- `supabase/schema.sql` always builds the whole database from empty, so a fresh dev project can be rebuilt from it.
- Dev data is test data. Nothing on dev touches production pages, accounts or photos.

## What keeps dev and previews apart from production

- **Own database and logins.** The dev project points at the dev Supabase project, so accounts, pages and photos made on dev never appear in production.
- **Links stay on dev.** The dev project's main address is wishwell-dev.vercel.app, and pull-request previews use their own address, for share links, sign-in, email links and "Start your own Wish Well". Nothing on dev sends people to production. (`lib/site.ts`)
- **A pink "Dev" tag** shows at the top of every page.
- **Not indexed:** preview builds tell search engines not to index them.
- **No old-address forwarding and no birthday subdomains** on previews.

## Setting up the dev environment

The one-time steps (Vercel settings, Supabase sign-in addresses, Google) are in [environments.md](environments.md).
