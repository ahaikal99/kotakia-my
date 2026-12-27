import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { newToken, verifyToken } from "./session-token";

export const SESSION_COOKIE = "kotakia_session";
const DAY = 24 * 60 * 60 * 1000;
const SHORT = 1 * DAY; // tanpa "Ingat saya"
const LONG = 30 * DAY; // dengan "Ingat saya"

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string, remember: boolean) {
  const ttl = remember ? LONG : SHORT;
  const expiresAt = new Date(Date.now() + ttl);
  const token = newToken(expiresAt);
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null;

  // Buang sesi lama yang sudah tamat (pembersihan ringan)
  await db.delete(sessions).where(lt(sessions.expiresAt, sql`now()`));
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt, userAgent: ua });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Tanpa "Ingat saya": cookie sesi pelayar (hilang bila pelayar ditutup)
    ...(remember ? { expires: expiresAt } : {}),
  });
}

export type SessionUser = {
  id: string;
  name: string;
  username: string | null;
  email: string;
  role: "admin" | "customer";
  /** ID sesi semasa (hash token), untuk kenal pasti "peranti ini" */
  sessionId: string;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !verifyToken(token, false)) return null;
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      email: users.email,
      role: users.role,
      sessionId: sessions.id,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, sql`now()`), eq(users.isActive, true)));
  return row ?? null;
}

export async function deleteSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}
