import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";

import { routing } from "@/lib/i18n/routing";

// ─────────────────────────────────────────────────────────────────────────────
// Middleware responsibilities (per Step C of the bootstrap brief):
//   (a) locale negotiation                       → next-intl
//   (b) attach cartId cookie if missing           → here
//   (c) attach customerAccessToken if logged in   → forwarded as a request
//                                                   header for Server Components
//                                                   to read
//   (d) populate x-buyer-company-id when the
//       customer belongs to a B2B company         → forwarded as request header
//                                                   (full resolution happens
//                                                   server-side in
//                                                   lib/b2b/context.ts since
//                                                   it needs Customer Account
//                                                   GraphQL access)
// ─────────────────────────────────────────────────────────────────────────────

const intl = createMiddleware(routing);

const CART_COOKIE = "hoh_cart";
const SESSION_COOKIE = "hoh_session";
const COMPANY_COOKIE = "hoh_company_id";

export default function middleware(req: NextRequest) {
  // Skip locale handling for assets/api so it doesn't try to redirect them.
  if (
    req.nextUrl.pathname.startsWith("/api") ||
    req.nextUrl.pathname.startsWith("/_next") ||
    req.nextUrl.pathname.match(
      /\.(?:ico|png|jpg|jpeg|svg|webp|avif|js|css|woff2?)$/,
    )
  ) {
    return NextResponse.next();
  }

  const response = intl(req);

  // (b) seed an opaque cart placeholder so the cookie exists. The real cart ID
  //     is written by Server Actions on first cartCreate — until then it's
  //     just a marker that this visitor passed through.
  if (!req.cookies.get(CART_COOKIE)) {
    response.cookies.set(CART_COOKIE, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
  }

  // (c) forward the customer access token cookie as a request header so RSC
  //     can read it without re-parsing cookies.
  const session = req.cookies.get(SESSION_COOKIE)?.value;
  if (session) {
    response.headers.set("x-customer-session", "present");
  }

  // (d) forward the buyer-company id if it's been resolved previously and
  //     persisted to a cookie by lib/b2b/context.ts.
  const companyId = req.cookies.get(COMPANY_COOKIE)?.value;
  if (companyId) {
    response.headers.set("x-buyer-company-id", companyId);
  }

  return response;
}

export const config = {
  // Match every path except _next assets and static files. The intl middleware
  // handles locale prefixing for the rest.
  matcher: ["/((?!_next|api/auth|api/revalidate|api/healthz|.*\\..*).*)"],
};
