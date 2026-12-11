import "server-only";
import { readFile } from "node:fs/promises";
import type { ImageResponse } from "next/og";
import { join } from "node:path";
import { ageOn, birthdayFromRow, type Birthday } from "./types";
import type { Phase } from "./time";

export type PageInfo = Birthday & { phase: Phase; revealAt: number; daysLeft: number };

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

const SLUG = /^[0-9]{8}-?[a-z0-9]+(-[a-z0-9]+)*$/; // 20261225-amara-k7q2z9 (and older 19951225amara)

/** Server-side lookup for metadata / share images. Never throws: returns null on any problem. */
export async function fetchBirthday(slug: string): Promise<PageInfo | null> {
  let s = "";
  try { s = decodeURIComponent(slug).toLowerCase(); } catch { return null; } // a broken link like /b/%%%
  if (!URL_ || !KEY || !SLUG.test(s)) return null;
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/get_birthday_page`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_slug: s }),
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const page = await res.json();
    if (!page?.birthday) return null;
    const revealAt = Date.parse(page.reveal_at);
    const daysLeft = Math.max(0, Math.ceil((revealAt - Date.parse(page.server_now)) / 86_400_000));
    return { ...birthdayFromRow(page.birthday), phase: page.phase, revealAt, daysLeft };
  } catch {
    return null;
  }
}

export function shareTitle(b: PageInfo | null) {
  if (!b) return "Happy Birthday! 🎉";
  if (b.phase === "countdown") return `Leave a birthday wish for ${b.firstName} 🎂`;
  return `Happy Birthday, ${b.firstName}! 🎉`;
}

export function shareDescription(b: PageInfo | null) {
  if (!b) return "A birthday celebration with messages, photos and videos.";
  const name = [b.firstName, b.lastName].filter(Boolean).join(" ");
  const age = ageOn(b.birthDate, b.celebrateOn);
  if (b.phase === "countdown") {
    const when = b.daysLeft <= 1 ? "tomorrow" : `in ${b.daysLeft} days`;
    return `${name} turns ${age} ${when}. Add your wish now: it stays sealed until the big day.`;
  }
  if (b.phase === "memories") return `Memories from ${name}'s ${age}th birthday: messages, photos and videos.`;
  return `Celebrating ${name}${age ? ` turning ${age}` : ""}. Open for balloons, messages, photos and videos.`;
}

// Fonts live in /assets/og-fonts (traced into standalone builds via next.config.ts).
const FONT_DIR = join(process.cwd(), "assets", "og-fonts");

type OgFont = NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"] extends (infer F)[] | undefined ? F : never;

/** Fonts for the share image. If they can't be read, the image still renders with the default font. */
export async function ogFonts(): Promise<OgFont[]> {
  const files = [
    ["Fraunces", "fraunces-latin-800-italic.woff", 800, "italic"],
    ["Fraunces", "fraunces-latin-600-normal.woff", 600, "normal"],
    ["DM Sans", "dm-sans-latin-700-normal.woff", 700, "normal"],
    ["Luckiest Guy", "luckiest-guy-latin-400-normal.woff", 400, "normal"],
  ] as const;
  const loaded = await Promise.all(
    files.map(async ([name, file, weight, style]): Promise<OgFont | null> => {
      try {
        const buf = await readFile(join(FONT_DIR, file));
        const data = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
        return { name, data, weight, style };
      } catch {
        return null;
      }
    })
  );
  return loaded.filter((f): f is OgFont => f !== null);
}
