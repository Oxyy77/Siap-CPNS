import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "siap_cpns_session";

const AUTH_PROTECTED_PREFIXES = [
  "/dashboard",
  "/target",
  "/latihan",
  "/simulasi",
  "/profil",
  "/admin",
];

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "dev-fallback-secret-change-in-production-32ch";
  return new TextEncoder().encode(secret);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = AUTH_PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!needsAuth) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      if (payload.role !== "ADMIN") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    }
    return NextResponse.next();
  } catch {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/target/:path*",
    "/latihan/:path*",
    "/simulasi/:path*",
    "/profil/:path*",
    "/admin/:path*",
  ],
};

