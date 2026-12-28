import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { IDLE_MINUTES } from "./session-config";
import { newToken, verifyToken } from "./session-token";

export const SESSION_COOKIE = "kotakia_session";
// Had maksimum satu sesi walaupun pengguna sentiasa aktif
const MAX_AGE = 24 * 60 * 60 * 1000;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Sesi masih sah: belum tamat DAN ada aktiviti dalam IDLE_MINUTES terakhir (disemak dengan masa DB). */
export const sessionAlive = sql`(${sessions.expiresAt} > now() and ${sessions.lastSeenAt} > now() - make_interval(mins => ${IDLE_MINUTES}))`;

export async function createSession(userId: string) {
  const expiresAt = new Date(Date.now() + MAX_AGE);
  const token = newToken(expiresAt);
  const ua = (await headers()).get("user-agent")?.slice(0, 300) ?? null;

  // Buang sesi lama yang sudah tamat atau terbiar (pembersihan ringan)
  await db.delete(sessions).where(sql`not ${sessionAlive}`);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt, userAgent: ua });

  // Cookie sesi pelayar: hilang bila pelayar ditutup
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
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

// Setiap permintaan yang disahkan dikira sebagai aktiviti: last_seen_at dikemas kini
// (paling kerap sekali seminit, supaya tidak menulis ke DB pada setiap permintaan).
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || !verifyToken(token, false)) return null;
  const id = hashToken(token);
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
    .where(and(eq(sessions.id, id), sessionAlive, eq(users.isActive, true)));
  if (!row) return null;
  await db
    .update(sessions)
    .set({ lastSeenAt: sql`now()` })
    .where(and(eq(sessions.id, id), sql`${sessions.lastSeenAt} < now() - interval '1 minute'`));
  return row;
}

export async function deleteSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}
