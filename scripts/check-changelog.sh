#!/usr/bin/env bash
# Checks that a pull request is versioned and documented. Used by the "Changelog" PR check; also runs locally.
#   scripts/check-changelog.sh <pr-number> [base-ref]     e.g.  scripts/check-changelog.sh 14 origin/main
# Passes only when:
#   1. package.json's version is higher than the base branch's
#   2. CHANGELOG.md has a "## [X.Y.Z]" entry for it that links this PR
#   3. the Summary table at the top of CHANGELOG.md has a row for it that links this PR
set -euo pipefail

PR="${1:?usage: check-changelog.sh <pr-number> [base-ref]}"
BASE="${2:-origin/main}"
[[ "$PR" =~ ^[0-9]+$ ]] || { echo "::error::PR number must be numeric"; exit 2; }

version="$(node -p 'require("./package.json").version')"
base_version="$(git show "$BASE:package.json" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).version))')"
esc="$(sed 's/\./\\./g' <<<"$version")"
errors=0
fail() { echo "::error title=Changelog::$*"; errors=$((errors + 1)); }

if [[ "$version" == "$base_version" || "$(printf '%s\n%s\n' "$base_version" "$version" | sort -V | tail -1)" != "$version" ]]; then
  fail "Bump the version in package.json: it's $version, and the base branch is already at $base_version. Feature → 0.x.0, fix/housekeeping → 0.x.y, on develop → 0.x.y-dev.N."
fi

entry="$(grep -m1 -E "^## \[$esc\]" CHANGELOG.md || true)"
if [[ -z "$entry" ]]; then
  fail "CHANGELOG.md has no '## [$version]' entry. Add one with what changed, the database change (or 'none') and why it matters."
elif ! grep -q "/pull/$PR)" <<<"$entry"; then
  fail "The CHANGELOG.md entry for $version must link this PR: · [PR #$PR](https://github.com/troinux-dev/birthdaywishes/pull/$PR)"
fi

# The Summary table sits between "## Summary" and the first version entry
row="$(awk '/^## Summary/{on=1; next} on && /^## \[/{exit} on' CHANGELOG.md | grep -m1 -E "^\| \[v$esc\]\(" || true)"
if [[ -z "$row" ]]; then
  fail "Add a row for v$version at the top of the Summary table in CHANGELOG.md: | [v$version](…/releases/tag/v$version) | [#$PR](…/pull/$PR) | one-line summary |"
elif ! grep -q "/pull/$PR)" <<<"$row"; then
  fail "The Summary row for v$version must link this PR: [#$PR](https://github.com/troinux-dev/birthdaywishes/pull/$PR)"
fi

if (( errors )); then exit 1; fi
echo "v$version is versioned and documented for PR #$PR (the base branch is at v$base_version)."
