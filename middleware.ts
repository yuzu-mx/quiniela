import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // Rutas admin: requieren isAdmin (chequeo server-side también en handlers).
    if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
      if (!token?.isAdmin) {
        return NextResponse.redirect(new URL("/home", req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token }) {
        return Boolean(token);
      },
    },
    pages: {
      signIn: "/login",
    },
  },
);

export const config = {
  matcher: [
    // Proteger todo excepto login, assets, NextAuth endpoints, public API
    "/((?!login|api/auth|_next/static|_next/image|favicon.ico|manifest.webmanifest|icons|api/settings).*)",
  ],
};
