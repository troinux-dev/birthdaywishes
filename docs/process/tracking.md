# Tracking work on the project board

Every feature request, bug fix and release has an **issue** on the [project board](https://github.com/users/troinux-dev/projects/1), and every **pull request** joins it too. The board then shows what's being built, what's on dev for testing, and what's in production.

## The items

| Item | Label | Todo | In progress | Done |
|---|---|---|---|---|
| Feature request | `type:feature` | requested | being worked on (`in-progress`) | deployed to **develop** (issue closed) |
| Bug fix | `type:bug` | reported | being fixed (`in-progress`) | deployed to **develop** (issue closed) |
| Process, docs, tooling | `type:chore` | planned | being worked on (`in-progress`) | deployed to **develop** (issue closed) |
| Release `vX.Y.Z` | `release` | planned | its first change is on **develop** (`in-progress`) | in **production** (issue closed) |
| Pull request | — | — | open | merged |

So a closed feature means "done and on dev, waiting for its release", and a closed release means "in production".

## Every issue has, before work starts

- a **user story**: "As a …, I want …, so that …";
- **acceptance criteria**: testable checks, ticked when built and tested;
- the **design**: board number and page on the design canvas (design comes first);
- the **docs**: requirements in `docs/features/…`, the data model if the database changes.

The issue templates (New issue › Feature request, Bug report, Release) open with these sections.

## Each item links to

- the **pull request**: the PR body starts with `Item: #N · Release: #R`;
- the **docs**: user stories and requirements (`docs/features/…`), the data model if the database changes, the to-do entry;
- the **design**: the board number and page on the design canvas;
- the **release** issue it ships in.

## The steps

1. **New request or bug:** open an issue with its type label and the links table (PR, docs, design, release). It starts in **Todo**.
2. **Start work:** add `in-progress` (→ In progress). Design first (canvas board), then build on a branch.
3. **Open the PR into `develop`:** link the item and the release (→ the PR shows In progress).
4. **Feature table:** a new feature adds a row to [docs/feature_table.md](../feature_table.md) in its PR, released in "vX.Y.Z (on dev)". At the production release, change it to the release version.
5. **Merged and deployed to develop:** close the item as completed with a comment naming the version (→ Done). Tick it in the release issue's "Items" list. The release gets `in-progress` if it doesn't have it yet.
6. **Release to production** (only with the owner's go-ahead): once the release PR into `main` is merged and deployed, close the release issue (→ Done).

## How the board stays in step

`.github/workflows/project-board.yml` adds each tracked issue and every pull request to the board and sets its Status, whenever an issue or PR changes. It also runs once a day to catch up. It needs a repository secret **`PROJECT_TOKEN`**:

1. Make a token: GitHub › your photo › **Settings › Developer settings › Personal access tokens › Tokens (classic) › Generate new token (classic)**.
   - Note: "Wish Well project board"
   - Expiration: 90 days, or your choice
   - Scope: tick **project** only
2. Copy the token.
3. Open the repository › **Settings › Secrets and variables › Actions › New repository secret**. Name it `PROJECT_TOKEN`, paste the token and save.
4. Repository › **Actions › Project board › Run workflow**, to add everything so far.

The token can only change project boards. It is never shown in logs, and the workflow never runs code from a pull request.
