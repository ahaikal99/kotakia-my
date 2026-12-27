import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { templateCategories, templates } from "@/db/schema";
import { FIELDS } from "@/components/editor/constants";
import type { StoredDesign } from "./templates";

// Template yang boleh ditempah (hanya "published")
export async function listBookableTemplates() {
  const rows = await db
    .select({
      id: templates.id,
      name: templates.name,
      premium: templates.isPremium,
      thumb: templates.thumbnailUrl,
      design: templates.design,
      category: templateCategories.name,
      categorySlug: templateCategories.slug,
    })
    .from(templates)
    .leftJoin(templateCategories, eq(templateCategories.id, templates.categoryId))
    .where(eq(templates.status, "published"))
    .orderBy(asc(templateCategories.sortOrder), desc(templates.updatedAt));
  return rows.map(({ design, ...t }) => ({ ...t, preview: preview(design) }));
}

export async function getBookableTemplate(templateId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(templateId)) return null;
  const [t] = await db
    .select({ id: templates.id, name: templates.name, premium: templates.isPremium, thumb: templates.thumbnailUrl, design: templates.design, category: templateCategories.name })
    .from(templates)
    .leftJoin(templateCategories, eq(templateCategories.id, templates.categoryId))
    .where(and(eq(templates.id, templateId), eq(templates.status, "published")));
  return t ? { ...t, design: undefined, preview: preview(t.design) } : null;
}

function preview(design: unknown) {
  const d = design as StoredDesign | null;
  return d?.canvas && typeof d.width === "number" && typeof d.height === "number"
    ? { canvas: d.canvas as Record<string, unknown>, width: d.width, height: d.height }
    : null;
}

export const SAMPLE_VALUES: Record<string, string> = Object.fromEntries(FIELDS.map((f) => [f.key, f.sample]));
