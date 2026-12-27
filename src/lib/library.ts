import "server-only";
import { requireAdmin } from "./auth";
import { and, asc, desc, eq, ilike, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets, fonts, templateCategories, templates } from "@/db/schema";
import { fileUrl } from "./storage";

export type AssetKind = (typeof assets.$inferSelect)["kind"];
export const ASSET_KINDS: { key: AssetKind; label: string }[] = [
  { key: "hiasan", label: "Hiasan" },
  { key: "bingkai", label: "Bingkai" },
  { key: "latar", label: "Latar" },
  { key: "ikon", label: "Ikon" },
  { key: "foto", label: "Foto" },
];

export const FONT_GROUPS = ["Serif", "Tulisan tangan", "Sans", "Arab", "Lain-lain"] as const;

// ---------- Kategori ----------
export async function listCategoriesWithCounts() {
  await requireAdmin();
  return db
    .select({
      id: templateCategories.id,
      name: templateCategories.name,
      slug: templateCategories.slug,
      description: templateCategories.description,
      isActive: templateCategories.isActive,
      sortOrder: templateCategories.sortOrder,
      total: sql<number>`count(${templates.id})::int`,
      published: sql<number>`(count(${templates.id}) filter (where ${templates.status} = 'published'))::int`,
    })
    .from(templateCategories)
    .leftJoin(templates, eq(templates.categoryId, templateCategories.id))
    .groupBy(templateCategories.id)
    .orderBy(asc(templateCategories.sortOrder), asc(templateCategories.name));
}

// ---------- Aset ----------
export async function listAssets(filter: { kind?: string; q?: string } = {}) {
  await requireAdmin();
  const where = [];
  if (filter.kind && ASSET_KINDS.some((k) => k.key === filter.kind)) where.push(eq(assets.kind, filter.kind as AssetKind));
  if (filter.q) where.push(ilike(assets.name, `%${filter.q}%`));
  const rows = await db
    .select({
      id: assets.id,
      name: assets.name,
      kind: assets.kind,
      storageKey: assets.storageKey,
      mimeType: assets.mimeType,
      sizeBytes: assets.sizeBytes,
      width: assets.width,
      height: assets.height,
      createdAt: assets.createdAt,
      usage: sql<number>`(select count(*)::int from "templates" t where t."design"::text like '%' || "assets"."storage_key" || '%')`,
    })
    .from(assets)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(assets.createdAt));
  return rows.map((r) => ({ ...r, url: fileUrl(r.storageKey), createdAt: r.createdAt.toISOString() }));
}

export async function assetCounts() {
  await requireAdmin();
  const rows = await db.select({ kind: assets.kind, n: sql<number>`count(*)::int`, bytes: sql<number>`coalesce(sum(${assets.sizeBytes}),0)::int` }).from(assets).groupBy(assets.kind);
  return {
    total: rows.reduce((a, r) => a + r.n, 0),
    bytes: rows.reduce((a, r) => a + r.bytes, 0),
    byKind: Object.fromEntries(rows.map((r) => [r.kind, r.n])) as Partial<Record<AssetKind, number>>,
  };
}

// ---------- Font ----------
export async function listFonts(opts: { activeOnly?: boolean } = {}) {
  await requireAdmin();
  const rows = await db
    .select({
      id: fonts.id,
      family: fonts.family,
      label: fonts.label,
      group: fonts.group,
      source: fonts.source,
      googleSpec: fonts.googleSpec,
      storageKey: fonts.storageKey,
      isActive: fonts.isActive,
      sortOrder: fonts.sortOrder,
      // Cari fontFamily di mana-mana tahap dalam JSON design (termasuk dalam kumpulan)
      usage: sql<number>`(select count(*)::int from "templates" t where jsonb_path_exists(t."design", '$.** ? (@.fontFamily == $f)', jsonb_build_object('f', "fonts"."family")))`,
    })
    .from(fonts)
    .where(opts.activeOnly ? eq(fonts.isActive, true) : undefined)
    .orderBy(asc(fonts.sortOrder), asc(fonts.family));
  return rows.map((r) => ({ ...r, fileUrl: r.storageKey ? fileUrl(r.storageKey) : null }));
}

export type FontRow = Awaited<ReturnType<typeof listFonts>>[number];
export type AssetRow = Awaited<ReturnType<typeof listAssets>>[number];
