import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/session-token";

// Semakan pantas tanpa database: token mesti bertandatangan sah dan belum tamat.
// Ini penting kerana segmen halaman statik dihantar terus tanpa menjalankan kod server.
// Pengesahan sebenar berlaku di server (AdminGate/CustomerGate & requireAdmin/requireCustomer dalam setiap action).
const SESSION_COOKIE = "kotakia_session";

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  // Server action: biar lalu. requireAdmin() dalam action akan menolak dan melencong
  // dengan betul (lencongan di sini merosakkan respons action di pelayar).
  if (req.method === "POST" && req.headers.has("next-action")) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!verifyToken(token)) {
    // Kawasan pelanggan (/akaun) ke /log-masuk; kawasan admin ke /admin/login
    const customer = pathname === "/akaun" || pathname.startsWith("/akaun/");
    const home = customer ? "/akaun" : "/admin";
    const url = new URL(customer ? "/log-masuk" : "/admin/login", req.url);
    if (pathname !== home) url.searchParams.set("next", pathname + search);
    const res = NextResponse.redirect(url);
    if (token) res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/akaun", "/akaun/:path*"],
};
