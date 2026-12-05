import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const user = process.env.APP_USER;
  const password = process.env.APP_PASSWORD;
  if (!user || !password) {
    return new NextResponse("Set APP_USER and APP_PASSWORD environment variables to protect this app.", { status: 503 });
  }
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Basic ")) {
    try {
      const [providedUser, ...rest] = atob(authorization.slice(6)).split(":");
      const providedPassword = rest.join(":");
      if (providedUser === user && providedPassword === password) return NextResponse.next();
    } catch { /* invalid credentials */ }
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Apartment Tracker", charset="UTF-8"' }
  });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
