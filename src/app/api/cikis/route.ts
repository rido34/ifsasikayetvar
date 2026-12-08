import { NextResponse } from "next/server";
import { destroySession, SESSION_COOKIE, sessionCookieBase } from "@/lib/session";

export const dynamic = "force-dynamic";

function clearAndRedirect(req: Request) {
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.headers.set("Cache-Control", "no-store");
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieBase(), maxAge: 0, expires: new Date(0) });
  return res;
}

// POST form (JavaScript gerekmez): oturumu kapatır, 303 ile ana sayfaya döner.
export async function POST(req: Request) {
  await destroySession();
  return clearAndRedirect(req);
}
