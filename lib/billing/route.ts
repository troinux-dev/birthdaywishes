import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/site";
import { admin, BillingError, userFrom } from "./server";
import { paystackConfigured } from "./paystack";

/** Shared wrapper for the signed-in billing routes: same-site only, signed in, small JSON bodies. */
export async function billingRoute(req: Request, run: (sb: SupabaseClient, user: User, body: unknown, origin: string) => Promise<unknown>) {
  try {
    const url = new URL(req.url);
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    const here = host && /^[A-Za-z0-9.-]+(:\d{2,5})?$/.test(host) ? new URL(`${url.protocol}//${host}`) : url;
    const local = ["127.0.0.1", "localhost"].includes(here.hostname) && process.env.VERCEL !== "1";
    const origin = local ? here.origin : SITE_URL || here.origin;
    const from = req.headers.get("origin");
    if (from && from !== origin && from !== here.origin) throw new BillingError("Not allowed.", 403);
    const sb = admin();
    if (!sb || !paystackConfigured()) throw new BillingError("Payments aren't switched on yet.", 503);
    const user = await userFrom(req, sb);
    const text = await req.text();
    if (text.length > 4000) throw new BillingError("Too large.", 413);
    let body: unknown = {};
    try { body = text ? JSON.parse(text) : {}; } catch { throw new BillingError("Bad request."); }
    return NextResponse.json(await run(sb, user, body, origin), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const status = e instanceof BillingError ? e.status : 500;
    if (status >= 500) console.error("billing:", (e as Error).message);
    const msg = e instanceof BillingError ? e.message : "Something went wrong with the payment. Please try again.";
    return NextResponse.json({ error: msg }, { status, headers: { "Cache-Control": "no-store" } });
  }
}
