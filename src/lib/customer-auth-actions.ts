"use server";

import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { dummyHash, hashPassword, verifyPassword } from "./password";
import { emailSchema, nameSchema, passwordSchema } from "./password-policy";
import { clientIp, hit } from "./rate-limit";
import { createSession, deleteSession } from "./session";

export type AuthState = { error?: string; fields?: Record<string, string> };

const MIN = 60 * 1000;

// Hanya benarkan lencongan ke kawasan pelanggan (elak open redirect)
function safeNext(v: FormDataEntryValue | null) {
  const s = typeof v === "string" ? v : "";
  return /^\/akaun(\/[\w\-/]*)?(\?[\w=&%-]*)?$/.test(s) ? s : "/akaun";
}

const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+?60|0)1[0-9]{7,9}$/.test(v), "Nombor telefon tidak sah (cth: 012-345 6789)");

const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirm: z.string(),
    terms: z.literal("on", { error: "Sila setuju dengan terma perkhidmatan" }),
  })
  .refine((v) => v.password === v.confirm, { message: "Pengesahan kata laluan tidak sama", path: ["confirm"] });

export async function register(_prev: AuthState, form: FormData): Promise<AuthState> {
  const raw = Object.fromEntries(["name", "email", "phone", "password", "confirm", "terms"].map((k) => [k, String(form.get(k) ?? "")]));
  const fields = { name: raw.name, email: raw.email, phone: raw.phone };
  const p = registerSchema.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0].message, fields };

  const ip = await clientIp();
  if (!hit(`daftar|${ip}`, 5, 60 * MIN)) return { error: "Terlalu banyak pendaftaran dari rangkaian ini. Cuba lagi kemudian.", fields };

  const [exists] = await db.select({ id: users.id }).from(users).where(eq(sql`lower(${users.email})`, p.data.email));
  if (exists) return { error: "Emel ini sudah didaftarkan. Sila log masuk.", fields };

  const [user] = await db
    .insert(users)
    .values({ name: p.data.name, email: p.data.email, phone: p.data.phone, passwordHash: await hashPassword(p.data.password), role: "customer" })
    .onConflictDoNothing()
    .returning({ id: users.id });
  if (!user) return { error: "Emel ini sudah didaftarkan. Sila log masuk.", fields };

  await createSession(user.id, true);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  redirect("/akaun?baru=1");
}

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Masukkan emel").max(120),
  password: z.string().min(1, "Masukkan kata laluan").max(200),
});

export async function customerLogin(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const p = loginSchema.safeParse({ email, password: form.get("password") });
  if (!p.success) return { error: p.error.issues[0].message, fields: { email } };

  const ip = await clientIp();
  // Had: 8 percubaan / 15 minit bagi setiap IP+emel, 30 bagi setiap IP
  if (!hit(`login|${ip}|${p.data.email}`, 8, 15 * MIN) || !hit(`login|${ip}`, 30, 15 * MIN))
    return { error: "Terlalu banyak percubaan. Cuba lagi dalam 15 minit.", fields: { email } };

  const [user] = await db
    .select({ id: users.id, role: users.role, passwordHash: users.passwordHash, isActive: users.isActive })
    .from(users)
    .where(eq(sql`lower(${users.email})`, p.data.email));
  // Sentiasa semak hash supaya masa respons tidak mendedahkan sama ada akaun wujud
  const ok = await verifyPassword(p.data.password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !user.passwordHash || !ok) return { error: "Emel atau kata laluan salah.", fields: { email } };

  // Status di bawah hanya didedahkan selepas kata laluan terbukti betul
  if (user.role !== "customer") return { error: "Ini akaun pentadbir. Sila log masuk melalui panel admin.", fields: { email } };
  if (!user.isActive) return { error: "Akaun ini telah dinyahaktifkan. Sila hubungi kami.", fields: { email } };

  await createSession(user.id, form.get("remember") === "on");
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  redirect(safeNext(form.get("next")));
}

export async function customerLogout() {
  await deleteSession();
  redirect("/log-masuk");
}
