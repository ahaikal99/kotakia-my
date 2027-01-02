"use server";

import { requireAdmin } from "./auth";
import { refresh, revalidatePath, revalidateTag } from "next/cache";
import { LANDING_TAG } from "./landing-tag";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, templates } from "@/db/schema";
import { relativizeSrcs } from "./file-src";
import { OPENING_IDS } from "./card-animation";

// Setiap action menyemak sesi pentadbir (requireAdmin) kerana action boleh dipanggil terus.
// Server action boleh dipanggil terus melalui POST, bukan hanya dari UI.

const id = z.uuid();

const saveSchema = z.object({
  id: id.optional(),
  name: z.string().trim().min(1, "Nama template diperlukan").max(120),
  categoryId: id.nullable(),
  design: z.object({
    version: z.literal(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    sizeId: z.string(),
    canvas: z.record(z.string(), z.unknown()),
    opening: z.enum(OPENING_IDS).optional(),
    pages: z
      .array(z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), name: z.string().trim().min(1).max(40), canvas: z.record(z.string(), z.unknown()) }))
      .max(10, "Maksimum 10 halaman tambahan")
      .optional(),
    cover: z.object({ canvas: z.record(z.string(), z.unknown()) }).nullable().optional(),
    music: z
      .object({
        songId: z.uuid().optional(),
        trigger: z.enum(["open", "delay", "page"]),
        delay: z.number().min(0).max(120),
        pageId: z.string().max(40).optional(),
        startAt: z.number().min(0).max(600),
      })
      .optional(),
  }),
  fields: z.array(z.string().regex(/^[a-z0-9_]+$/)).max(50),
  thumbnail: z.string().startsWith("data:image/").max(600_000).nullable(),
});

export type SaveTemplateInput = z.infer<typeof saveSchema>;
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string; fields?: Record<string, string> };

function slugify(name: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "template";
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function saveTemplate(input: SaveTemplateInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak sah" };
  const v = parsed.data;

  const values = {
    name: v.name,
    categoryId: v.categoryId,
    design: relativizeSrcs(v.design),
    fields: v.fields,
    thumbnailUrl: v.thumbnail,
  };

  if (v.id) {
    const [row] = await db.update(templates).set(values).where(eq(templates.id, v.id)).returning({ id: templates.id });
    if (!row) return { ok: false, error: "Template tidak ditemui" };
    revalidatePath("/admin/template");
    revalidateTag(LANDING_TAG, "max");
    refresh();
    return { ok: true, data: row };
  }
  const [row] = await db
    .insert(templates)
    .values({ ...values, slug: slugify(v.name) })
    .returning({ id: templates.id });
  revalidatePath("/admin/template");
  revalidateTag(LANDING_TAG, "max");
  refresh();
  return { ok: true, data: row };
}

export async function setTemplateStatus(
  templateId: string,
  status: "draft" | "published" | "archived",
): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(templateId).success) return { ok: false, error: "ID tidak sah" };
  if (status === "published") {
    const [t] = await db.select({ fields: templates.fields }).from(templates).where(eq(templates.id, templateId));
    if (!t) return { ok: false, error: "Template tidak ditemui" };
    if (t.fields.length === 0)
      return { ok: false, error: "Tambah sekurang-kurangnya satu medan dinamik sebelum terbit, supaya pelanggan boleh isi maklumat." };
  }
  await db.update(templates).set({ status }).where(eq(templates.id, templateId));
  revalidateTag(LANDING_TAG, "max");
  refresh();
  return { ok: true, data: undefined };
}

export async function setTemplatePremium(templateId: string, isPremium: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(templateId).success) return { ok: false, error: "ID tidak sah" };
  await db.update(templates).set({ isPremium }).where(eq(templates.id, templateId));
  revalidateTag(LANDING_TAG, "max");
  refresh();
  return { ok: true, data: undefined };
}

export async function setTemplateCategory(templateId: string, categoryId: string | null): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(templateId).success || (categoryId && !id.safeParse(categoryId).success))
    return { ok: false, error: "ID tidak sah" };
  await db.update(templates).set({ categoryId }).where(eq(templates.id, templateId));
  revalidateTag(LANDING_TAG, "max");
  refresh();
  return { ok: true, data: undefined };
}

export async function duplicateTemplate(templateId: string): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  if (!id.safeParse(templateId).success) return { ok: false, error: "ID tidak sah" };
  const [t] = await db.select().from(templates).where(eq(templates.id, templateId));
  if (!t) return { ok: false, error: "Template tidak ditemui" };
  const name = `${t.name} (salinan)`;
  const [row] = await db
    .insert(templates)
    .values({
      name,
      slug: slugify(name),
      categoryId: t.categoryId,
      design: t.design,
      fields: t.fields,
      thumbnailUrl: t.thumbnailUrl,
      isPremium: t.isPremium,
      status: "draft",
    })
    .returning({ id: templates.id });
  refresh();
  return { ok: true, data: row };
}

export async function deleteTemplate(templateId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(templateId).success) return { ok: false, error: "ID tidak sah" };
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(cards)
    .where(eq(cards.templateId, templateId));
  if (n > 0) return { ok: false, error: `Template ini digunakan oleh ${n} kad pelanggan. Arkibkan sahaja.` };
  await db.delete(templates).where(eq(templates.id, templateId));
  revalidateTag(LANDING_TAG, "max");
  refresh();
  return { ok: true, data: undefined };
}
