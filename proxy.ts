import { NextResponse, type NextRequest } from "next/server";
import { OLD_HOSTS, SITE_URL } from "./lib/site";

// 19861210thandeka.yourdomain.com/        → /b/19861210thandeka
// 19861210thandeka.yourdomain.com/wishes  → /b/19861210thandeka/wishes
// (also works locally: 19861210thandeka.localhost:3000)
const SLUG = /^[0-9]{8}-?[a-z0-9]+(-[a-z0-9]+)*$/; // 20261225-amara-k7q2z9 (and older 19951225amara)

export function proxy(request: NextRequest) {
  // A mangled link (e.g. /b/%%%) can't be decoded; show the Wish Well not-found page instead of a server error.
  try { decodeURIComponent(request.nextUrl.pathname); } catch {
    const url = request.nextUrl.clone();
    url.pathname = "/not-found-page";
    url.search = "";
    return NextResponse.rewrite(url);
  }
  const raw = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const host = raw.split(",")[0].trim().split(":")[0].toLowerCase();
  // Once the main domain is set, old addresses (e.g. the Vercel one) forward to it, keeping the path.
  if (SITE_URL && OLD_HOSTS.includes(host)) {
    const { pathname, search } = request.nextUrl;
    return NextResponse.redirect(`${SITE_URL}${pathname}${search}`, 308);
  }

  const sub = host.split(".")[0];
  const isSubdomain = host.split(".").length >= (host.endsWith("localhost") ? 2 : 3);

  if (!isSubdomain || !SLUG.test(sub)) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/b/")) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/b/${sub}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/|api/|icon.svg|apple-icon.png|favicon.ico|brand/|themes/|sw.js|manifest.webmanifest|icon-192.png|icon-512.png).*)"],
};
