import "server-only";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { requireAdmin } from "./auth";
import { describeDevice, fmtDateTime } from "./format";
import { sessionAlive } from "./session";
import { IDLE_MINUTES } from "./session-config";

export async function listAdmins() {
  const me = await requireAdmin();
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      email: users.email,
      isActive: users.isActive,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      // Nama jadual ditulis penuh: Drizzle tidak melayakkan lajur dalam subquery
      activeSessions: sql<number>`(select count(*)::int from "sessions" s where s."user_id" = "users"."id" and s."expires_at" > now() and s."last_seen_at" > now() - make_interval(mins => ${IDLE_MINUTES}))`,
    })
    .from(users)
    .where(eq(users.role, "admin"))
    .orderBy(desc(users.isActive), asc(users.createdAt));
  return rows.map((r) => ({
    ...r,
    isSelf: r.id === me.id,
    lastLoginAt: fmtDateTime(r.lastLoginAt),
    createdAt: fmtDateTime(r.createdAt)!,
  }));
}

export type AdminRow = Awaited<ReturnType<typeof listAdmins>>[number];

// Sesi aktif milik admin yang sedang log masuk (untuk Tetapan → Keselamatan)
export async function listMySessions() {
  const me = await requireAdmin();
  const rows = await db
    .select({ id: sessions.id, userAgent: sessions.userAgent, createdAt: sessions.createdAt, lastSeenAt: sessions.lastSeenAt })
    .from(sessions)
    .where(sql`${sessions.userId} = ${me.id} and ${sessionAlive}`)
    .orderBy(desc(sessions.createdAt));
  return rows.map((r) => ({
    // Jangan hantar hash sesi penuh ke pelayar: cukup 12 aksara untuk dikenal pasti
    ref: r.id.slice(0, 12),
    device: describeDevice(r.userAgent),
    createdAt: fmtDateTime(r.createdAt)!,
    lastSeenAt: fmtDateTime(r.lastSeenAt)!,
    current: r.id === me.sessionId,
  }));
}

export async function getMyProfile() {
  const me = await requireAdmin();
  const [row] = await db
    .select({ name: users.name, username: users.username, email: users.email, phone: users.phone, lastLoginAt: users.lastLoginAt })
    .from(users)
    .where(eq(users.id, me.id));
  return { ...row, lastLoginAt: fmtDateTime(row.lastLoginAt) };
}
