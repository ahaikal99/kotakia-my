"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, like, ne, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, orders, sessions, users } from "@/db/schema";
import { requireAdmin } from "./auth";
import { hashPassword, verifyPassword } from "./password";
import { emailSchema, nameSchema, passwordSchema, usernameSchema } from "./password-policy";
import { deleteSession } from "./session";
import type { ActionResult } from "./template-actions";

const id = z.uuid();
const fail = (error: string) => ({ ok: false as const, error });
const ok = { ok: true as const, data: undefined };
const done = (...paths: string[]) => {
  paths.forEach((p) => revalidatePath(p));
  refresh();
};

async function clash(username: string, email: string, exceptId?: string) {
  const rows = await db
    .select({ username: users.username, email: users.email })
    .from(users)
    .where(
      and(
        or(sql`lower(${users.username}) = ${username}`, sql`lower(${users.email}) = ${email}`),
        exceptId ? ne(users.id, exceptId) : undefined,
      ),
    );
  if (rows.some((r) => r.username?.toLowerCase() === username)) return `Nama pengguna "${username}" sudah digunakan`;
  if (rows.some((r) => r.email.toLowerCase() === email)) return `Emel ${email} sudah digunakan oleh akaun lain`;
  return null;
}

async function targetAdmin(adminId: string) {
  if (!id.safeParse(adminId).success) return null;
  const [row] = await db.select().from(users).where(and(eq(users.id, adminId), eq(users.role, "admin")));
  return row ?? null;
}

// ================= Pengurusan pentadbir =================
const profileSchema = z.object({ name: nameSchema, username: usernameSchema, email: emailSchema });

export async function createAdmin(input: { name: string; username: string; email: string; password: string }): Promise<ActionResult> {
  await requireAdmin();
  const p = profileSchema.extend({ password: passwordSchema }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const c = await clash(p.data.username, p.data.email);
  if (c) return fail(c);
  await db.insert(users).values({
    name: p.data.name,
    username: p.data.username,
    email: p.data.email,
    passwordHash: await hashPassword(p.data.password),
    role: "admin",
  });
  done("/admin/pentadbir");
  return ok;
}

export async function updateAdmin(adminId: string, input: { name: string; username: string; email: string }): Promise<ActionResult> {
  await requireAdmin();
  const target = await targetAdmin(adminId);
  if (!target) return fail("Pentadbir tidak ditemui");
  const p = profileSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const c = await clash(p.data.username, p.data.email, adminId);
  if (c) return fail(c);
  await db.update(users).set(p.data).where(eq(users.id, adminId));
  done("/admin/pentadbir", "/admin/tetapan");
  return ok;
}

export async function resetAdminPassword(adminId: string, password: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (adminId === me.id) return fail("Untuk kata laluan anda sendiri, guna Tetapan → Keselamatan.");
  const target = await targetAdmin(adminId);
  if (!target) return fail("Pentadbir tidak ditemui");
  const p = passwordSchema.safeParse(password);
  if (!p.success) return fail(p.error.issues[0].message);
  await db.update(users).set({ passwordHash: await hashPassword(p.data) }).where(eq(users.id, adminId));
  // Paksa log masuk semula dengan kata laluan baharu
  await db.delete(sessions).where(eq(sessions.userId, adminId));
  done("/admin/pentadbir");
  return ok;
}

export async function setAdminActive(adminId: string, active: boolean): Promise<ActionResult> {
  const me = await requireAdmin();
  if (adminId === me.id) return fail("Anda tidak boleh menyahaktifkan akaun sendiri.");
  const target = await targetAdmin(adminId);
  if (!target) return fail("Pentadbir tidak ditemui");
  await db.update(users).set({ isActive: active }).where(eq(users.id, adminId));
  if (!active) await db.delete(sessions).where(eq(sessions.userId, adminId));
  done("/admin/pentadbir");
  return ok;
}

export async function revokeAdminSessions(adminId: string): Promise<ActionResult> {
  const me = await requireAdmin();
  const target = await targetAdmin(adminId);
  if (!target) return fail("Pentadbir tidak ditemui");
  // Untuk diri sendiri: kekalkan sesi peranti ini
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, adminId), adminId === me.id ? ne(sessions.id, me.sessionId) : undefined));
  done("/admin/pentadbir", "/admin/tetapan");
  return ok;
}

export async function deleteAdmin(adminId: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (adminId === me.id) return fail("Anda tidak boleh memadam akaun sendiri.");
  const target = await targetAdmin(adminId);
  if (!target) return fail("Pentadbir tidak ditemui");
  // Jadual pesanan & kad dipadam bersama (cascade): jangan padam akaun yang memilikinya
  const [{ n }] = await db
    .select({
      n: sql<number>`((select count(*) from ${orders} where ${orders.userId} = ${adminId}) + (select count(*) from ${cards} where ${cards.userId} = ${adminId}))::int`,
    })
    .from(sql`(select 1) as x`);
  if (n > 0) return fail("Akaun ini mempunyai pesanan atau kad. Nyahaktifkan sahaja.");
  await db.delete(users).where(eq(users.id, adminId));
  done("/admin/pentadbir");
  return ok;
}

// ================= Akaun saya (Tetapan) =================
export async function updateMyProfile(input: { name: string; username: string; email: string }): Promise<ActionResult> {
  const me = await requireAdmin();
  return updateAdmin(me.id, input);
}

export async function changeMyPassword(input: { current: string; password: string; confirm: string }): Promise<ActionResult> {
  const me = await requireAdmin();
  const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, me.id));
  if (!row?.passwordHash || !(await verifyPassword(input.current ?? "", row.passwordHash)))
    return fail("Kata laluan semasa salah.");
  const p = passwordSchema.safeParse(input.password);
  if (!p.success) return fail(p.error.issues[0].message);
  if (input.password !== input.confirm) return fail("Pengesahan kata laluan tidak sepadan.");
  if (input.password === input.current) return fail("Kata laluan baharu mesti berbeza dari kata laluan semasa.");
  await db.update(users).set({ passwordHash: await hashPassword(p.data) }).where(eq(users.id, me.id));
  // Log keluar semua peranti lain; peranti ini kekal
  await db.delete(sessions).where(and(eq(sessions.userId, me.id), ne(sessions.id, me.sessionId)));
  done("/admin/tetapan", "/admin/pentadbir");
  return ok;
}

export async function revokeMySession(ref: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!/^[a-f0-9]{12}$/.test(ref)) return fail("Sesi tidak sah");
  if (me.sessionId.startsWith(ref)) {
    await deleteSession();
    redirect("/admin/login");
  }
  await db.delete(sessions).where(and(eq(sessions.userId, me.id), like(sessions.id, `${ref}%`)));
  done("/admin/tetapan", "/admin/pentadbir");
  return ok;
}

export async function revokeMyOtherSessions(): Promise<ActionResult> {
  const me = await requireAdmin();
  await db.delete(sessions).where(and(eq(sessions.userId, me.id), ne(sessions.id, me.sessionId)));
  done("/admin/tetapan", "/admin/pentadbir");
  return ok;
}
