import "server-only";
import { readFile } from "node:fs/promises";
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

const fontDir = (pkg: string) => join(process.cwd(), "node_modules", "@fontsource", pkg, "files");

export async function ogFonts() {
  const [serifItalic, serif, sans, cartoon] = await Promise.all([
    readFile(join(fontDir("fraunces"), "fraunces-latin-800-italic.woff")),
    readFile(join(fontDir("fraunces"), "fraunces-latin-600-normal.woff")),
    readFile(join(fontDir("dm-sans"), "dm-sans-latin-700-normal.woff")),
    readFile(join(fontDir("luckiest-guy"), "luckiest-guy-latin-400-normal.woff")),
  ]);
  return [
    { name: "Fraunces", data: serifItalic, weight: 800 as const, style: "italic" as const },
    { name: "Fraunces", data: serif, weight: 600 as const, style: "normal" as const },
    { name: "DM Sans", data: sans, weight: 700 as const, style: "normal" as const },
    { name: "Luckiest Guy", data: cartoon, weight: 400 as const, style: "normal" as const },
  ];
}
