export const WISH_COLORS = ["pink", "sun", "mint", "sky", "lilac"] as const;
export type WishColor = (typeof WISH_COLORS)[number];

export type Birthday = {
  id: string;
  slug: string;
  firstName: string;
  lastName: string;
  birthDate: string; // yyyy-mm-dd
  tagline: string; // "{age}" is replaced with the age
  theme: string; // see lib/themes.ts
  themeOptions: { teamA?: string; teamB?: string }; // per-page theme options (Sports Bar team colours)
  celebrateOn: string; // yyyy-mm-dd: the day the page is revealed (defaults to the next birthday)
  timezone: string; // IANA zone of the admin who created the page; phases change at its midnight
  ownerId?: string; // the account that manages the page (only on the dashboard; visitors never get it)
  /** "hidden" after an admin hid it following a report (v0.14.0). */
  moderation: "ok" | "hidden";
  moderationReason?: string;
  moderationNote?: string;
  reviewRequestedAt?: string;
};

export type Wish = {
  id: string;
  from: string;
  text: string;
  color: WishColor;
  createdAt: string;
  hidden: boolean;
  /** Reaction counts by kind, e.g. { heart: 3, cheers: 1 } */
  reactions: Partial<Record<ReactionKind, number>>;
};

// The four reactions visitors can pick from (one each per wish/photo/video).
// Keys must be allowed by react_to_wish() and react_to_media() in supabase/schema.sql.
export const REACTIONS = [
  { kind: "heart", emoji: "❤️", label: "Love" },
  { kind: "cheers", emoji: "🥂", label: "Cheers" },
  { kind: "partying", emoji: "🥳", label: "Party" },
  { kind: "clap", emoji: "👏", label: "Applause" },
] as const;
export type ReactionKind = (typeof REACTIONS)[number]["kind"];

export type MediaView = {
  id: string;
  kind: "image" | "video";
  path: string;
  url: string;
  caption: string;
  inBalloons: boolean;
  /** Hidden by the owner: kept for them, never shown on the public page (v0.18.0-dev.5). */
  hidden: boolean;
  createdAt: string;
  reactions: Partial<Record<ReactionKind, number>>;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function birthdayFromRow(r: any): Birthday {
  return {
    id: r.id, slug: r.slug, firstName: r.first_name, lastName: r.last_name,
    birthDate: r.birth_date, ownerId: r.owner_id ?? undefined, tagline: r.tagline, theme: r.theme ?? "midnight", themeOptions: r.theme_options ?? {},
    celebrateOn: r.celebrate_on ?? r.birth_date, timezone: r.timezone ?? "Africa/Johannesburg",
    moderation: r.moderation === "hidden" ? "hidden" : "ok", moderationReason: r.moderation_reason ?? undefined,
    moderationNote: r.moderation_note ?? undefined, reviewRequestedAt: r.review_requested_at ?? undefined,
  };
}

/** The age they turn in the year of their celebration day. */
export function ageOn(birthDate: string, celebrateOn: string): number {
  const by = Number(birthDate.slice(0, 4));
  const cy = Number(celebrateOn.slice(0, 4));
  return by && cy ? Math.max(0, cy - by) : 0;
}

/**
 * The age they're celebrating: the birthday closest to today (within ~6 months either side),
 * so a page opened a few days after the birthday still says the right number.
 */
export function ageFor(birthDate: string, today = new Date()): number {
  const [y, m, d] = birthDate.split("-").map(Number);
  if (!y || !m || !d) return 0;
  const thisYear = today.getFullYear();
  const bday = new Date(thisYear, m - 1, d);
  const days = (today.getTime() - bday.getTime()) / 86400000;
  const year = days < -182 ? thisYear - 1 : days > 182 ? thisYear + 1 : thisYear;
  return Math.max(0, year - y);
}

/** Whole days until the next birthday (0 = today). */
export function daysUntil(birthDate: string, today = new Date()): number {
  const [, m, d] = birthDate.split("-").map(Number);
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let next = new Date(t.getFullYear(), m - 1, d);
  if (next < t) next = new Date(t.getFullYear() + 1, m - 1, d);
  return Math.round((next.getTime() - t.getTime()) / 86400000);
}
