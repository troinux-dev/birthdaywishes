import "server-only";
import { readFile } from "node:fs/promises";
import type { ImageResponse } from "next/og";
import { join } from "node:path";
import { ageFor, birthdayFromRow, type Birthday } from "./types";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

const SLUG = /^[0-9]{8}[a-z0-9]+(-[a-z0-9]+)*$/;

/** Server-side lookup for metadata / share images. Never throws: returns null on any problem. */
export async function fetchBirthday(slug: string): Promise<Birthday | null> {
  const s = decodeURIComponent(slug).toLowerCase();
  if (!URL_ || !KEY || !SLUG.test(s)) return null;
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/get_birthday`, {
      method: "POST",
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_slug: s }),
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    return row ? birthdayFromRow(row) : null;
  } catch {
    return null;
  }
}

export function shareTitle(b: Birthday | null) {
  return b ? `Happy Birthday, ${b.firstName}! 🎉` : "Happy Birthday! 🎉";
}

export function shareDescription(b: Birthday | null) {
  if (!b) return "A birthday celebration with messages, photos and videos.";
  const age = ageFor(b.birthDate);
  return `Celebrating ${[b.firstName, b.lastName].filter(Boolean).join(" ")}${age ? ` turning ${age}` : ""}. Open for balloons, messages, photos and videos.`;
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
