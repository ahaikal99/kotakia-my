"use server";

import { requireAdmin } from "./auth";
import { refresh, revalidatePath, revalidateTag } from "next/cache";
import { LANDING_TAG } from "./landing-tag";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { assets, fonts, templateCategories, templates } from "@/db/schema";
import { deleteFile, fileUrl, saveFile } from "./storage";
import { normalizeSvg } from "./svg";
import type { ActionResult } from "./template-actions";

// Setiap action menyemak sesi pentadbir (requireAdmin) kerana action boleh dipanggil terus.

const id = z.uuid();
const done = (paths: string[]) => {
  paths.forEach((p) => revalidatePath(p));
  revalidateTag(LANDING_TAG, "max"); // kategori & template dipaparkan di landing page
  refresh();
};
const fail = (error: string) => ({ ok: false as const, error });

function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "kategori";
}

// Tukar susunan dengan jiran (atas/bawah)
async function swapOrder(
  table: typeof templateCategories | typeof fonts,
  rowId: string,
  dir: "up" | "down",
) {
  const rows = await db.select({ id: table.id, sortOrder: table.sortOrder }).from(table).orderBy(asc(table.sortOrder));
  const i = rows.findIndex((r) => r.id === rowId);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return;
  // Normalkan susunan dahulu supaya tiada nilai sama
  const ordered = rows.map((r, k) => ({ ...r, sortOrder: k }));
  [ordered[i].sortOrder, ordered[j].sortOrder] = [ordered[j].sortOrder, ordered[i].sortOrder];
  await db.transaction(async (tx) => {
    for (const r of ordered) await tx.update(table).set({ sortOrder: r.sortOrder }).where(eq(table.id, r.id));
  });
}

// ================= Kategori =================
const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori sekurang-kurangnya 2 huruf").max(60),
  slug: z.string().trim().max(60).optional(),
  description: z.string().trim().max(200).optional(),
});

export async function saveCategory(categoryId: string | null, input: z.infer<typeof categorySchema>): Promise<ActionResult> {
  await requireAdmin();
  const p = categorySchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const slug = slugify(p.data.slug || p.data.name);
  const clash = await db
    .select({ id: templateCategories.id })
    .from(templateCategories)
    .where(categoryId ? and(eq(templateCategories.slug, slug), ne(templateCategories.id, categoryId)) : eq(templateCategories.slug, slug));
  if (clash.length) return fail(`Slug "${slug}" sudah digunakan oleh kategori lain`);

  const values = { name: p.data.name, slug, description: p.data.description || null };
  if (categoryId) {
    if (!id.safeParse(categoryId).success) return fail("ID tidak sah");
    await db.update(templateCategories).set(values).where(eq(templateCategories.id, categoryId));
  } else {
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${templateCategories.sortOrder}), -1)::int` }).from(templateCategories);
    await db.insert(templateCategories).values({ ...values, sortOrder: max + 1 });
  }
  done(["/admin/kategori", "/admin/template"]);
  return { ok: true, data: undefined };
}

export async function setCategoryActive(categoryId: string, isActive: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(categoryId).success) return fail("ID tidak sah");
  await db.update(templateCategories).set({ isActive }).where(eq(templateCategories.id, categoryId));
  done(["/admin/kategori", "/admin/template"]);
  return { ok: true, data: undefined };
}

export async function moveCategory(categoryId: string, dir: "up" | "down"): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(categoryId).success) return fail("ID tidak sah");
  await swapOrder(templateCategories, categoryId, dir);
  done(["/admin/kategori", "/admin/template"]);
  return { ok: true, data: undefined };
}

export async function deleteCategory(categoryId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(categoryId).success) return fail("ID tidak sah");
  // Template dalam kategori ini menjadi "Tiada kategori" (FK on delete set null)
  await db.delete(templateCategories).where(eq(templateCategories.id, categoryId));
  done(["/admin/kategori", "/admin/template"]);
  return { ok: true, data: undefined };
}

// ================= Aset & gambar =================
const IMAGE_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/gif": "gif",
};
const MAX_ASSET = 5 * 1024 * 1024;
const kindSchema = z.enum(["hiasan", "latar", "bingkai", "ikon", "foto"]);

export async function uploadAsset(form: FormData): Promise<ActionResult<{ id: string; url: string }>> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Tiada fail");
  const ext = IMAGE_EXT[file.type];
  if (!ext) return fail(`${file.name}: format tidak disokong (guna PNG, JPG, WEBP, SVG atau GIF)`);
  if (file.size > MAX_ASSET) return fail(`${file.name}: melebihi 5MB`);
  const kind = kindSchema.safeParse(form.get("kind"));
  const num = (v: FormDataEntryValue | null) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  };

  let data: ArrayBuffer = await file.arrayBuffer();
  let width = num(form.get("width"));
  let height = num(form.get("height"));
  if (ext === "svg") {
    const text = new TextDecoder().decode(data);
    if (!/<svg\b/i.test(text)) return fail(`${file.name}: fail SVG tidak sah`);
    const fixed = normalizeSvg(text);
    data = new TextEncoder().encode(fixed.svg).buffer as ArrayBuffer;
    width = fixed.width ?? width;
    height = fixed.height ?? height;
  }

  const key = await saveFile("assets", data, ext);
  const name = String(form.get("name") || file.name).replace(/\.[a-z0-9]+$/i, "").slice(0, 80) || "Gambar";
  const [row] = await db
    .insert(assets)
    .values({
      name,
      kind: kind.success ? kind.data : "hiasan",
      storageKey: key,
      mimeType: file.type,
      sizeBytes: data.byteLength,
      width,
      height,
    })
    .returning({ id: assets.id });
  done(["/admin/aset"]);
  return { ok: true, data: { id: row.id, url: fileUrl(key) } };
}

export async function updateAsset(assetId: string, input: { name: string; kind: string }): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(assetId).success) return fail("ID tidak sah");
  const name = z.string().trim().min(1, "Nama diperlukan").max(80).safeParse(input.name);
  const kind = kindSchema.safeParse(input.kind);
  if (!name.success) return fail(name.error.issues[0].message);
  if (!kind.success) return fail("Jenis aset tidak sah");
  await db.update(assets).set({ name: name.data, kind: kind.data }).where(eq(assets.id, assetId));
  done(["/admin/aset"]);
  return { ok: true, data: undefined };
}

export async function deleteAsset(assetId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(assetId).success) return fail("ID tidak sah");
  const [a] = await db.select().from(assets).where(eq(assets.id, assetId));
  if (!a) return fail("Aset tidak ditemui");
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(templates)
    .where(sql`${templates.design}::text like ${"%" + a.storageKey + "%"}`);
  if (n > 0) return fail(`Gambar ini digunakan dalam ${n} template. Buang dari template dahulu.`);
  await db.delete(assets).where(eq(assets.id, assetId));
  await deleteFile(a.storageKey);
  done(["/admin/aset"]);
  return { ok: true, data: undefined };
}

// ================= Font =================
const groupSchema = z.enum(["Serif", "Tulisan tangan", "Sans", "Arab", "Lain-lain"]);
const familySchema = z
  .string()
  .trim()
  .min(2, "Nama font diperlukan")
  .max(60)
  .regex(/^[A-Za-z0-9 ]+$/, "Nama font hanya huruf, nombor dan ruang");

async function familyTaken(family: string) {
  const r = await db.select({ id: fonts.id }).from(fonts).where(sql`lower(${fonts.family}) = lower(${family})`);
  return r.length > 0;
}

export async function addGoogleFont(input: { family: string; group: string; spec?: string }): Promise<ActionResult> {
  await requireAdmin();
  const family = familySchema.safeParse(input.family);
  const group = groupSchema.safeParse(input.group);
  if (!family.success) return fail(family.error.issues[0].message);
  if (!group.success) return fail("Kumpulan font tidak sah");
  const spec = (input.spec ?? "").trim();
  if (spec && !/^[a-z,]+@[0-9;,.]+$/i.test(spec)) return fail("Format variasi tidak sah. Contoh: wght@400;700");
  if (await familyTaken(family.data)) return fail("Font ini sudah ada dalam senarai");

  // Pastikan font wujud di Google Fonts (hanya nama font dihantar)
  const url = `https://fonts.googleapis.com/css2?family=${family.data.replace(/ /g, "+")}${spec ? `:${spec}` : ""}&display=swap`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" });
    if (!res.ok) return fail(`"${family.data}" tidak ditemui di Google Fonts${spec ? " dengan variasi itu" : ""}. Semak ejaan (huruf besar/kecil penting).`);
  } catch {
    return fail("Tidak dapat menghubungi Google Fonts. Semak sambungan internet.");
  }

  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${fonts.sortOrder}), -1)::int` }).from(fonts);
  await db.insert(fonts).values({
    family: family.data,
    label: family.data,
    group: group.data,
    source: "google",
    googleSpec: spec || null,
    sortOrder: max + 1,
  });
  done(["/admin/font"]);
  return { ok: true, data: undefined };
}

const FONT_EXT = ["woff2", "woff", "ttf", "otf"];

export async function uploadFont(form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Tiada fail");
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!FONT_EXT.includes(ext)) return fail("Format font mesti WOFF2, WOFF, TTF atau OTF");
  if (file.size > 3 * 1024 * 1024) return fail("Fail font melebihi 3MB");
  const family = familySchema.safeParse(form.get("family"));
  const group = groupSchema.safeParse(form.get("group"));
  if (!family.success) return fail(family.error.issues[0].message);
  if (!group.success) return fail("Kumpulan font tidak sah");
  if (await familyTaken(family.data)) return fail("Nama font ini sudah digunakan");

  const key = await saveFile("fonts", await file.arrayBuffer(), ext);
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${fonts.sortOrder}), -1)::int` }).from(fonts);
  await db.insert(fonts).values({
    family: family.data,
    label: family.data,
    group: group.data,
    source: "upload",
    storageKey: key,
    sortOrder: max + 1,
  });
  done(["/admin/font"]);
  return { ok: true, data: undefined };
}

export async function updateFont(fontId: string, input: { label?: string; group?: string; isActive?: boolean }): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(fontId).success) return fail("ID tidak sah");
  const values: Partial<typeof fonts.$inferInsert> = {};
  if (input.label !== undefined) {
    const l = z.string().trim().min(1).max(60).safeParse(input.label);
    if (!l.success) return fail("Label tidak sah");
    values.label = l.data;
  }
  if (input.group !== undefined) {
    const g = groupSchema.safeParse(input.group);
    if (!g.success) return fail("Kumpulan tidak sah");
    values.group = g.data;
  }
  if (input.isActive !== undefined) values.isActive = input.isActive;
  await db.update(fonts).set(values).where(eq(fonts.id, fontId));
  done(["/admin/font"]);
  return { ok: true, data: undefined };
}

export async function moveFont(fontId: string, dir: "up" | "down"): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(fontId).success) return fail("ID tidak sah");
  await swapOrder(fonts, fontId, dir);
  done(["/admin/font"]);
  return { ok: true, data: undefined };
}

export async function deleteFont(fontId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(fontId).success) return fail("ID tidak sah");
  const [f] = await db.select().from(fonts).where(eq(fonts.id, fontId));
  if (!f) return fail("Font tidak ditemui");
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(templates)
    .where(sql`jsonb_path_exists(${templates.design}, '$.** ? (@.fontFamily == $f)', jsonb_build_object('f', ${f.family}::text))`);
  if (n > 0) return fail(`Font ini digunakan dalam ${n} template. Nyahaktifkan sahaja.`);
  await db.delete(fonts).where(eq(fonts.id, fontId));
  if (f.storageKey) await deleteFile(f.storageKey);
  done(["/admin/font"]);
  return { ok: true, data: undefined };
}
