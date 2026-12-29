// Compares OSV-Scanner results (and new packages' licences) between a pull request and its base branch.
// Usage: node osv-compare.mjs <osv-head.json> [<osv-base.json> <base/package-lock.json>] <head/package-lock.json>
// Exit 1 when the pull request adds a known vulnerability or a new package under a licence we can't ship.
import { readFileSync, existsSync } from "node:fs";

const args = process.argv.slice(2);
const [headOsv] = args;
const headLock = args[args.length - 1];
const pr = args.length === 4;
const [, baseOsv, baseLock] = pr ? args : [];

const read = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const vulns = (f) => {
  const d = read(f); const out = new Map();
  if (!d) return out;
  for (const r of d.results ?? []) for (const p of r.packages ?? []) for (const v of p.vulnerabilities ?? [])
    out.set(`${p.package.name}@${p.package.version} ${v.id}`, v.summary ?? "");
  return out;
};
const pkgs = (f) => {
  const d = read(f); const out = new Map();
  for (const [path, p] of Object.entries(d?.packages ?? {})) {
    if (!path) continue; // the project itself
    const name = path.split("node_modules/").pop();
    out.set(`${name}@${p.version}`, p.license ?? "");
  }
  return out;
};

if (!existsSync(headOsv)) { console.log("::error title=OSV::The scan produced no results file."); process.exit(1); }
const head = vulns(headOsv);
let failed = false;

if (!pr) {
  console.log(head.size ? `Known vulnerabilities in dependencies (${head.size}):` : "No known vulnerabilities in dependencies.");
  for (const [k, s] of head) console.log(`  ${k}  ${s}`);
  process.exit(0); // npm audit blocks high/critical; this is the full list for information
}

const base = vulns(baseOsv);
const added = [...head].filter(([k]) => !base.has(k));
for (const [k, s] of added) { console.log(`::error title=New vulnerability::${k} ${s}`); failed = true; }
if (!added.length) console.log(`No new vulnerabilities (${head.size} known, all already on the base branch).`);

const before = pkgs(baseLock), after = pkgs(headLock);
const fresh = [...after].filter(([k]) => !before.has(k));
const BAD = /\b(A?GPL|SSPL|BUSL|Commons-Clause)\b/i;
for (const [k, lic] of fresh) {
  if (!lic || /UNLICENSED/i.test(lic)) { console.log(`::error title=New package with no licence::${k}`); failed = true; }
  else if (BAD.test(lic) && !/LGPL/i.test(lic)) { console.log(`::error title=Licence not allowed::${k} (${lic})`); failed = true; }
}
console.log(`${fresh.length} new or changed package(s) checked for licences.`);
process.exit(failed ? 1 : 0);
