import { billingRoute } from "@/lib/billing/route";
import { confirm } from "@/lib/billing/server";

/** POST { reference } → { status, tier, kind, periodEnd }. Checks the payment with Paystack itself. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (req: Request) => billingRoute(req, (sb, user, body) => confirm(sb, user, String((body as { reference?: unknown }).reference ?? "")));
