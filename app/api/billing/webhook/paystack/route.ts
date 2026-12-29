import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { admin, handleEvent } from "@/lib/billing/server";
import { PAYSTACK_IPS, verifySignature } from "@/lib/billing/paystack";

/**
 * Paystack webhook (set this URL in Paystack › Settings › API Keys & Webhooks):
 *   dev:        https://wishwell-dev.vercel.app/api/billing/webhook/paystack
 *   production: https://wishwellhq.co/api/billing/webhook/paystack
 * Checks: Paystack's address list, the HMAC SHA-512 signature, at most 64 KB. Each event is stored once.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  if (process.env.PAYSTACK_SKIP_IP_CHECK !== "1" && !PAYSTACK_IPS.includes(ip)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const raw = await req.text();
  if (raw.length > 65536) return NextResponse.json({ error: "too large" }, { status: 413 });
  if (!verifySignature(raw, req.headers)) return NextResponse.json({ error: "bad signature" }, { status: 401 });
  const sb = admin();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 503 });
  try {
    const key = createHash("sha256").update(raw).digest("hex");
    const result = await handleEvent(sb, raw, key);
    if (result === "store-failed") return NextResponse.json({ error: "retry" }, { status: 500 });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    console.error("billing webhook:", (e as Error).message);
    return NextResponse.json({ error: "retry" }, { status: 500 });
  }
}
