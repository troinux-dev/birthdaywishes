import { NextResponse, type NextRequest } from "next/server";
import { admin, expire } from "@/lib/billing/server";

/** Daily (vercel.json): plans past their end go back to Free; one-year plans get reminders 30 and 7 days before. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const sb = admin();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 503 });
  return NextResponse.json({ expired: await expire(sb) });
}
