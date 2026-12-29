import { billingRoute } from "@/lib/billing/route";
import { startCheckout } from "@/lib/billing/server";

/** POST { tier: "pro"|"pro_plus", mode: "renew"|"once", kind?: "upgrade", tz } → { url } (Paystack's page). */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (req: Request) => billingRoute(req, (sb, user, body, origin) => startCheckout(sb, user, body, origin));
