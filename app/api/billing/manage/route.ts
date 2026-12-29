import { billingRoute } from "@/lib/billing/route";
import { manage } from "@/lib/billing/server";

/** POST { action: "card" | "cancel" | "refund" }. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (req: Request) => billingRoute(req, (sb, user, body) => manage(sb, user, (body as { action?: unknown }).action));
