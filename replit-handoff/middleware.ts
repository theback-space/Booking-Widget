// Route Protection Middleware
// Public: /book, /embed, /forms, /login, /api/auth, /api/webhooks, /api/booking, /
// Protected: /dashboard/*, /api/dashboard/*

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Public routes - no auth required
  if (
    pathname.startsWith("/book") ||
    pathname.startsWith("/embed") ||
    pathname.startsWith("/forms") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/webhooks") ||
    pathname.startsWith("/api/embed") ||
    pathname.startsWith("/api/booking") ||
    pathname === "/"
  ) {
    return NextResponse.next();
  }

  // Dashboard routes require authentication
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/api/dashboard")) {
    const token = await getToken({
      req,
      secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    });
    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
