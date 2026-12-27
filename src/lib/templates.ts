import "server-only";
import { requireAdmin } from "./auth";
import { and, asc, desc, eq, ilike, sql } from "drizzle-orm";
import { db } from "@/db";
import { templateCategories, templates } from "@/db/schema";

export type TemplateStatus = (typeof templates.$inferSelect)["status"];

// Bentuk JSON yang disimpan dalam lajur `design`
export type StoredDesign = {
  version: 1;
  width: number;
  height: number;
  sizeId: string;
  canvas: Record<string, unknown>;
  /** Animasi buka kad (lihat card-animation.ts) */
  opening?: string;
  /** Halaman tambahan selepas halaman utama (lihat card-design.ts) */
  pages?: { id: string; name: string; canvas: Record<string, unknown> }[];
  /** Halaman sampul (skrin buka kad) yang didesign sendiri */
  cover?: { canvas: Record<string, unknown> } | null;
  /** Lagu latar & bila ia dimainkan */
  music?: { songId?: string; trigger: string; delay: number; pageId?: string; startAt: number };
};

export async function listCategories() {
  await requireAdmin();
  return db
    .select({ id: templateCategories.id, name: templateCategories.name, slug: templateCategories.slug })
    .from(templateCategories)
    .orderBy(asc(templateCategories.sortOrder));
}

export async function listTemplates(filter: { status?: string; category?: string; q?: string }) {
  await requireAdmin();
  const where = [];
  if (filter.status && ["draft", "published", "archived"].includes(filter.status))
    where.push(eq(templates.status, filter.status as TemplateStatus));
  if (filter.category) where.push(eq(templateCategories.slug, filter.category));
  if (filter.q) where.push(ilike(templates.name, `%${filter.q}%`));

  return db
    .select({
      id: templates.id,
      name: templates.name,
      status: templates.status,
      isPremium: templates.isPremium,
      thumbnailUrl: templates.thumbnailUrl,
      fields: templates.fields,
      width: sql<number>`(${templates.design}->>'width')::int`,
      height: sql<number>`(${templates.design}->>'height')::int`,
      updatedAt: templates.updatedAt,
      categoryId: templates.categoryId,
      categoryName: templateCategories.name,
      // Nota: Drizzle tidak meletakkan nama jadual pada lajur dalam subquery, jadi tulis penuh
      cardCount: sql<number>`(select count(*)::int from "cards" c where c."template_id" = "templates"."id")`,
    })
    .from(templates)
    .leftJoin(templateCategories, eq(templates.categoryId, templateCategories.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(templates.updatedAt));
}

export async function templateCounts() {
  await requireAdmin();
  const rows = await db
    .select({ status: templates.status, n: sql<number>`count(*)::int` })
    .from(templates)
    .groupBy(templates.status);
  const by = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<TemplateStatus, number>>;
  return {
    total: rows.reduce((a, r) => a + r.n, 0),
    published: by.published ?? 0,
    draft: by.draft ?? 0,
    archived: by.archived ?? 0,
  };
}

export async function getTemplate(id: string) {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db.select().from(templates).where(eq(templates.id, id));
  return row ?? null;
}
