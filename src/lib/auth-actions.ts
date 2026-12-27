"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { dummyHash, verifyPassword } from "./password";
import { createSession, deleteSession } from "./session";

export type LoginState = { error?: string; username?: string };

// Had percubaan log masuk (dalam memori; cukup untuk satu server).
// Untuk banyak server, pindahkan ke Redis/database.
const WINDOW = 15 * 60 * 1000;
const MAX_FAILS = 5;
const fails = new Map<string, { count: number; until: number }>();

function limited(key: string) {
  const f = fails.get(key);
  if (!f) return 0;
  if (Date.now() > f.until) {
    fails.delete(key);
    return 0;
  }
  return f.count >= MAX_FAILS ? Math.ceil((f.until - Date.now()) / 60000) : 0;
}
function recordFail(key: string) {
  const f = fails.get(key);
  if (!f || Date.now() > f.until) fails.set(key, { count: 1, until: Date.now() + WINDOW });
  else f.count++;
}

// Hanya benarkan lencongan ke laluan admin dalaman (elak open redirect)
function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/admin") && !s.startsWith("/admin/login") && !s.includes("//") ? s : "/admin";
}

const schema = z.object({
  username: z.string().trim().min(1, "Masukkan nama pengguna").max(100),
  password: z.string().min(1, "Masukkan kata laluan").max(200),
});

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ username: form.get("username"), password: form.get("password") });
  const username = String(form.get("username") ?? "").trim();
  if (!parsed.success) return { error: parsed.error.issues[0].message, username };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
  const key = `${ip}|${parsed.data.username.toLowerCase()}`;
  const wait = limited(key);
  if (wait) return { error: `Terlalu banyak percubaan. Cuba lagi dalam ${wait} minit.`, username };

  const ident = parsed.data.username.toLowerCase();
  const [user] = await db
    .select({ id: users.id, role: users.role, passwordHash: users.passwordHash, isActive: users.isActive })
    .from(users)
    .where(or(eq(sql`lower(${users.username})`, ident), eq(sql`lower(${users.email})`, ident)));

  // Sentiasa jalankan semakan hash supaya masa respons tidak mendedahkan akaun wujud atau tidak
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !user.passwordHash || !ok || user.role !== "admin") {
    recordFail(key);
    return { error: "Nama pengguna atau kata laluan salah.", username };
  }

  fails.delete(key);
  // Hanya dedahkan status ini selepas kata laluan terbukti betul
  if (!user.isActive) return { error: "Akaun ini telah dinyahaktifkan. Hubungi pentadbir lain.", username };
  await createSession(user.id, form.get("remember") === "on");
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await deleteSession();
  redirect("/admin/login");
}
