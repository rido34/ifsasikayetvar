import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { env } from "./env";

export type SessionData = { userId?: string };

export const SESSION_COOKIE = "sh_session";

export function sessionCookieBase() {
  return {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
  };
}

// Ortam değişkeni modül yüklenirken değil, istek anında okunur (Workers'ta process.env istekte dolar).
function sessionOptions(): SessionOptions {
  const password = env("SESSION_SECRET");
  if (!password || password.length < 32) throw new Error("SESSION_SECRET en az 32 karakter olmalı");
  return {
    password,
    cookieName: SESSION_COOKIE,
    cookieOptions: {
      ...sessionCookieBase(),
      maxAge: 60 * 60 * 24 * 30,
    },
  };
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

/** Oturum çerezini, set edilirken kullanılan aynı path/secure/sameSite ile siler. */
export async function destroySession() {
  const s = await getSession();
  s.destroy();
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { ...sessionCookieBase(), maxAge: 0, expires: new Date(0) });
}

export async function currentUser() {
  const s = await getSession();
  if (!s.userId) return null;
  return db.user.findUnique({ where: { id: s.userId }, include: { company: true } });
}

export async function requireUser(next = "/") {
  const u = await currentUser();
  if (!u) redirect(`/giris?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin() {
  const u = await currentUser();
  if (!u || u.role !== "ADMIN") redirect("/giris?next=/admin");
  return u;
}
