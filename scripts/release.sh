#!/usr/bin/env bash
# Creates the git tag and GitHub Release for a version, using its CHANGELOG.md entry as the notes.
#
#   scripts/release.sh               release the version in package.json at the current commit (HEAD)
#   scripts/release.sh --backfill    also release every older CHANGELOG version that has no release yet,
#                                    each at its own merge commit (found from the "(#N)" PR number)
#
# Safe to re-run: an existing release is left alone, except that its notes are refreshed
# when its CHANGELOG.md entry has changed since (for example, a screenshot added later).
# Needs: git history (fetch-depth 0), the GitHub CLI with a token that can write contents (GH_TOKEN),
#        and GITHUB_REPOSITORY (set automatically in Actions). DRY_RUN=1 prints instead of creating.
#        PRERELEASE=1 (set for the develop branch) publishes a pre-release that is never marked latest.
set -euo pipefail

REPO="${GITHUB_REPOSITORY:-troinux-dev/birthdaywishes}"
CHANGELOG="CHANGELOG.md"
CHANGELOG_URL="https://github.com/$REPO/blob/main/CHANGELOG.md"
HEAD_SHA="$(git rev-parse HEAD)"

note()  { echo "::notice::$*"; }
fail()  { echo "::error::$*"; exit 1; }

# "## [0.9.0] - 2026-12-11 · Title · [PR #10](…)"
heading_for() { grep -m1 -E "^## \[$(sed 's/\./\\./g' <<<"$1")\]" "$CHANGELOG" || true; }

# Release title: "v0.9.0 · Title" (date and PR link dropped)
title_for() {
  sed -E 's/^## \[([^]]+)\] - [0-9-]+ · /v\1 · /; s/ · \[PR #[0-9]+\]\([^)]*\)$//' <<<"$1"
}

# The entry's body: everything under its heading up to the next version, minus the trailing "---"
notes_for() {
  awk -v h="$1" '
    $0 == h { on = 1; next }
    on && (/^## \[/ || /^\[[0-9]+\.[0-9]+\.[0-9]+\]: /) { exit }
    on { line[++n] = $0 }
    END {
      s = 1; while (s <= n && line[s] ~ /^[[:space:]]*$/) s++                 # leading blanks
      e = n; while (e >= s && line[e] ~ /^([[:space:]]*|---)$/) e--             # trailing blanks and ---
      for (i = s; i <= e; i++) print line[i]
    }
  ' "$CHANGELOG"
  printf '\n---\nFull changelog: %s\n' "$CHANGELOG_URL"
}

# Merge commit for a backfilled version
commit_for() {
  local version="$1" heading="$2" pr
  pr="$(grep -oE '\[PR #[0-9]+\]' <<<"$heading" | grep -oE '[0-9]+' || true)"
  if [[ -n "$pr" ]]; then
    git log --format='%H %s' | awk -v n="(#$pr)" 'index($0, n) && substr($0, length($0) - length(n) + 1) == n { print $1; exit }'
  elif [[ "$version" == "0.0.0" ]]; then
    git rev-list --max-parents=0 HEAD | tail -1
  else
    # Oldest commit that set package.json to this version
    git log --reverse --format=%H -G"\"version\": \"$version\"" -- package.json | head -1
  fi
}

release() { # version sha latest(true|false)
  local version="$1" sha="$2" latest="$3" tag="v$1" heading title notes
  heading="$(heading_for "$version")"
  [[ -n "$heading" ]] || fail "CHANGELOG.md has no entry for [$version]. Add one (see the PR template) and re-run this workflow."
  title="$(title_for "$heading")"
  notes="$(mktemp)"; notes_for "$heading" > "$notes"
  local existing
  if existing="$(gh api "repos/$REPO/releases/tags/$tag" --jq .body 2>/dev/null)"; then
    if [[ "$existing" == "$(cat "$notes")" ]]; then
      note "$tag already released, notes up to date"
    elif [[ "${DRY_RUN:-}" == 1 ]]; then
      echo "── would refresh the notes of $tag"
    else
      gh release edit "$tag" --repo "$REPO" --notes-file "$notes" >/dev/null
      note "Refreshed the notes of $tag from CHANGELOG.md"
    fi
    return
  fi
  [[ -n "$sha" ]] || fail "Couldn't find the merge commit for $tag."
  if [[ "${DRY_RUN:-}" == 1 ]]; then
    echo "── would release $tag at ${sha:0:7} (latest=$latest): $title"; sed 's/^/   │ /' "$notes"; return
  fi
  # gh creates the tag on the target commit if it doesn't exist yet
  local extra=()
  if [[ "${PRERELEASE:-}" == 1 ]]; then extra=(--prerelease); latest=false; fi
  gh release create "$tag" --repo "$REPO" --target "$sha" --title "$title" --notes-file "$notes" --latest="$latest" "${extra[@]}"
  note "Released $tag · $title"
}

current="$(node -p 'require("./package.json").version')"

if [[ "${1:-}" == "--backfill" ]]; then
  # Oldest first, so the newest release is created last
  for v in $(grep -oE '^## \[[0-9]+\.[0-9]+\.[0-9]+\]' "$CHANGELOG" | grep -oE '[0-9.]+[0-9]' | tac); do
    [[ "$v" == "$current" ]] && continue
    release "$v" "$(commit_for "$v" "$(heading_for "$v")")" false
  done
fi

# Only pre-release versions (0.x.y-dev.N) are released from develop, and only plain versions from main
if [[ "${PRERELEASE:-}" == 1 && "$current" != *-* ]]; then note "develop is at $current, not a pre-release version: nothing to release"; exit 0; fi
if [[ "${PRERELEASE:-}" != 1 && "$current" == *-* ]]; then fail "main must not carry a pre-release version ($current). Set the final version before merging develop into main."; fi
release "$current" "$HEAD_SHA" true
