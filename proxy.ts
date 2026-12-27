import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "./lib/server-admin-auth";

function secure(res: NextResponse): NextResponse {
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Cache-Control", "no-store, max-age=0");
  return res;
}

/** Seluruh halaman /admin (kecuali login) wajib memiliki sesi pengurus terverifikasi. */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const valid = verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);

  if (pathname === "/admin/login") {
    if (valid && !searchParams.has("reauth")) return secure(NextResponse.redirect(new URL("/admin", request.url)));
    return secure(NextResponse.next());
  }
  if (!valid) return secure(NextResponse.redirect(new URL("/admin/login", request.url)));
  return secure(NextResponse.next());
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
