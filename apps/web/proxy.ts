import { NextResponse, type NextRequest } from "next/server";

const AUTH_COOKIE = "token";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/profile",
  "/settings",
  "/interviews",
  "/applications",
  "/recruiter",
  "/invite",
  "/jobs/new",
  "/jobs/manage",
  "/jobs/recommended",
  "/notifications",
  "/messages",
];

const AUTH_PAGES = ["/login", "/signup"];

/**
 * Optimistic UX only: a cookie's presence is not proof of a valid session.
 * Every protected tRPC procedure still verifies the JWT + session row.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = request.cookies.has(AUTH_COOKIE);

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (AUTH_PAGES.includes(pathname) && hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/interviews/:path*",
    "/applications/:path*",
    "/recruiter/:path*",
    "/invite/:path*",
    "/jobs/new/:path*",
    "/jobs/manage/:path*",
    "/jobs/recommended/:path*",
    "/notifications/:path*",
    "/messages/:path*",
    "/login",
    "/signup",
  ],
};
