#!/usr/bin/env bash
# Wish Well security guards: checks specific to this app, run in CI on every PR and push to develop and main.
# Fails on anything that could leak data: secrets in code or in the browser bundle, tables without
# row-level security, unsafe SECURITY DEFINER functions, or secret settings exposed to the browser.
#   scripts/security/check.sh            static checks
#   scripts/security/check.sh --bundle   also scan the built browser bundle (.next/static), after `next build`
set -uo pipefail
cd "$(dirname "$0")/../.."
fail=0; warn=0
bad()  { echo "✗ $*"; fail=$((fail+1)); }
note() { echo "! $*"; warn=$((warn+1)); }
ok()   { echo "✓ $*"; }
SRC="app components lib proxy.ts next.config.ts"

# 1. Server-only secrets are read only in server code (API routes), never in browser code.
SECRETS='SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY|VAPID_PRIVATE_KEY|RESEND_API_KEY|CRON_SECRET|GOOGLE_CLIENT_SECRET|PAYSTACK_SECRET_KEY|PAYSTACK_WEBHOOK_SECRET'
hits=$(grep -rnE "process\.env\.($SECRETS)|env\[['\"]($SECRETS)|env\(['\"]($SECRETS)" $SRC 2>/dev/null | grep -v "^app/api/" || true)
# lib/billing/* may read them too, but only in files marked import "server-only" (never bundled for browsers).
hits=$(echo "$hits" | while IFS= read -r h; do [ -z "$h" ] && continue; f=${h%%:*}; case "$f" in lib/billing/*) head -3 "$f" | grep -q 'import "server-only"' && continue;; esac; echo "$h"; done)
[ -z "$hits" ] && ok "server-only secrets are read only in app/api/ and server-only lib/billing" || { bad "server-only secret read outside app/api/:"; echo "$hits"; }

# 2. No secret ever gets a browser-visible name.
hits=$(grep -rnoE "NEXT_PUBLIC_[A-Z_]*(SECRET|SERVICE_ROLE|PRIVATE|PASSWORD|RESEND|CRON)[A-Z_]*" $SRC $(git ls-files '.env*') .github 2>/dev/null || true)
[ -z "$hits" ] && ok "no secret uses a NEXT_PUBLIC_ name" || { bad "secret-looking NEXT_PUBLIC_ name:"; echo "$hits"; }

# 3. Committed env files hold only public values.
for f in $(git ls-files '.env*' 2>/dev/null); do
  extra=$(grep -vE '^\s*(#|$)' "$f" | cut -d= -f1 | grep -vE '^(NEXT_PUBLIC_|NEXT_)?(SUPABASE_URL|SUPABASE_PUBLISHABLE_KEY|SUPABASE_ANON_KEY|GOOGLE_CLIENT_ID|SITE_DOMAIN|APP_ENV|VAPID_PUBLIC_KEY|OLD_HOSTS|ROOT_DOMAIN|CONTACT_EMAIL)$' || true)
  [ -z "$extra" ] && ok "$f holds only public settings" || bad "$f has non-public settings: $extra"
done
[ -z "$(git ls-files '.env.local' '*.env.local' '.env.*.local' 2>/dev/null)" ] && ok "no .env.local committed" || bad ".env.local is committed"

# 4. Secret-shaped strings in tracked files (service-role JWTs, Supabase secret keys, private keys, Resend and Google secrets).
pat='eyJhbGciOi[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]*cm9sZSI6InNlcnZpY2Vfcm9sZS|sb_secret_[A-Za-z0-9_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|re_[A-Za-z0-9]{8}_[A-Za-z0-9]{16,}|GOCSPX-[A-Za-z0-9_-]{10,}'
hits=$(git grep -nIE "$pat" -- . ':!package-lock.json' ':!scripts/security/check.sh' 2>/dev/null || true)
[ -z "$hits" ] && ok "no secret-shaped strings in tracked files" || { bad "secret-shaped string committed:"; echo "$hits" | cut -c1-160; }

# 5. Database: every public table has row-level security; definer functions pin search_path; anon gets no blanket writes.
S=supabase/schema.sql
before=$fail
tables=$(grep -oiE "create table (if not exists )?public\.[a-z_]+" $S | awk '{print $NF}' | sort -u)
for t in $tables; do grep -qiE "alter table $t[[:space:]]+enable row level security" $S || bad "table $t has no row-level security"; done
[ $fail -eq $before ] && ok "every table in schema.sql enables row-level security ($(echo "$tables" | wc -w | tr -d ' ') tables)"
python3 - "$S" <<'PY' || fail=$((fail+1))
import re, sys
s = open(sys.argv[1]).read()
bad = []
for m in re.finditer(r"create or replace function\s+(public\.[a-z_]+)\s*\((.*?)\$\$", s, re.S | re.I):
    head = m.group(0)
    if re.search(r"security\s+definer", head, re.I) and not re.search(r"set\s+search_path", head, re.I):
        bad.append(m.group(1))
if bad:
    print("✗ SECURITY DEFINER without a fixed search_path:", ", ".join(sorted(set(bad)))); sys.exit(1)
print("✓ every SECURITY DEFINER function pins its search_path")
PY
hits=$(grep -niE "grant (all|insert|update|delete)[^;]* on (table )?public\.[a-z_]+ to [^;]*\banon\b" $S || true)
[ -z "$hits" ] && ok "anon has no direct insert/update/delete grants" || note "anon write grants (check they're intended):"$'\n'"$hits"

# 6. Dangerous code patterns in app code.
hits=""
while IFS=: read -r f n rest; do
  [ -z "$f" ] && continue
  prev=$(sed -n "$((n-1))p" "$f")
  echo "$prev$rest" | grep -q "safe:" || hits+="$f:$n:$rest"$'\n'
done < <(grep -rnE "dangerouslySetInnerHTML|\beval\(|new Function\(" app components lib 2>/dev/null)
hits=$(echo -n "$hits" | sed '/^$/d')
[ -z "$hits" ] && ok "no innerHTML injection / eval" || bad "unreviewed HTML injection / eval (if safe, add a comment with safe: and the reason on the line above):"$'\n'"$hits"

# 7. Built browser bundle: no server secrets or service-role tokens shipped to visitors.
if [ "${1:-}" = "--bundle" ]; then
  if [ -d .next/static ]; then
    hits=$(grep -rlE "$pat|$SECRETS" .next/static 2>/dev/null || true)
    [ -z "$hits" ] && ok "browser bundle contains no secrets or secret names" || { bad "browser bundle leaks:"; echo "$hits"; }
  else bad "--bundle given but .next/static is missing (run next build first)"; fi
fi

echo "── $fail problem(s), $warn note(s)"
[ $fail -eq 0 ]
