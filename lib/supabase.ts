import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// Supabase's new "publishable" key (sb_publishable_…). The legacy anon key also works here.
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const MEDIA_BUCKET = "birthday-media";

export type AuthSettings = { google: boolean; signUp: boolean };

let settings: Promise<AuthSettings> | null = null;
/**
 * Which sign-in options are switched on, read from Supabase itself when the app loads.
 * Turning Google on or off in Supabase shows or hides the button on any host: no build setting.
 */
export function authSettings(): Promise<AuthSettings> {
  if (!isConfigured) return Promise.resolve({ google: false, signUp: false });
  settings ??= fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((j) => ({ google: j?.external?.google === true, signUp: j?.disable_signup !== true }))
    .catch(() => { settings = null; return { google: false, signUp: true }; });
  return settings;
}

/** Production's Supabase project. Only builds of `main` may use it. */
const PROD_REF = "viwuuyrcbmnqbzfysjgq";
const GIT_REF = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF ?? "";
/**
 * Safety catch: a Vercel build of any branch other than `main` (develop, a feature preview) refuses the
 * production database. It must be given its own (the dev project) in its Vercel settings.
 */
export const blockedProdDatabase = !!GIT_REF && GIT_REF !== "main" && SUPABASE_URL.includes(PROD_REF);

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY) && !blockedProdDatabase;

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!isConfigured) throw new Error("Supabase env vars are missing");
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return client;
}
