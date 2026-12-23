/**
 * Try before signing up (v0.17.0 journey decision): a first event built before an account exists.
 * It lives only in this browser for 1 hour. No link, no photos, no wishes, nothing in the database,
 * so it can never affect real pages. Signing up within the hour turns it into a normal page.
 */
export const DRAFT_KEY = "ww:draft";
export const DRAFT_TTL_MS = 60 * 60 * 1000;
export type Draft = { first: string; last: string; date: string; theme: string; themeOptions: { teamA?: string; teamB?: string }; expires: number };

export function saveDraft(d: Omit<Draft, "expires">): Draft {
  const full = { ...d, expires: Date.now() + DRAFT_TTL_MS };
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(full)); } catch { /* private mode: the draft just isn't kept */ }
  return full;
}
export function readDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null;
    if (!d) return null;
    if (!d.expires || d.expires < Date.now() || !d.first || !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || !d.theme) { clearDraft(); return null; }
    return d;
  } catch { return null; }
}
export function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } }
