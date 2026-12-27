import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { q } from "@/db/sql";
import { db } from "@/db";
import { cards, templateCategories, templates } from "@/db/schema";
import { FIELDS } from "@/components/editor/constants";
import { fontsFor } from "./design-fonts";
import type { StoredDesign } from "./templates";
import { durationLabel, listActivePackages } from "./packages";
import { readSettings } from "./settings";
import { LANDING_TAG } from "./landing-tag";

export const DEMO_SLUG = "arif-najihah";

// Data awam untuk landing page. Hanya template "published" & kategori aktif; tiada data pelanggan.
export async function getLandingData() {
  "use cache";
  cacheTag(LANDING_TAG);
  cacheLife("hours");

  const [tpl, cats, settings, demo, pkgs] = await Promise.all([
    db
      .select({
        id: templates.id,
        name: templates.name,
        thumb: templates.thumbnailUrl,
        premium: templates.isPremium,
        design: templates.design,
        category: templateCategories.name,
      })
      .from(templates)
      .leftJoin(templateCategories, eq(templateCategories.id, templates.categoryId))
      .where(eq(templates.status, "published"))
      .orderBy(desc(templates.updatedAt))
      .limit(8),
    db
      .select({
        name: templateCategories.name,
        slug: templateCategories.slug,
        n: sql<number>`(select count(*)::int from ${templates} where ${templates.categoryId} = ${q(templateCategories.id)} and ${templates.status} = 'published')`,
      })
      .from(templateCategories)
      .where(eq(templateCategories.isActive, true))
      .orderBy(asc(templateCategories.sortOrder), asc(templateCategories.name)),
    readSettings(),
    db
      .select({ id: templates.id })
      .from(cards)
      .innerJoin(templates, eq(templates.id, cards.templateId))
      .where(and(eq(cards.slug, DEMO_SLUG), eq(templates.status, "published")))
      .limit(1),
    listActivePackages(),
  ]);

  // Design halaman utama sahaja (untuk dilukis dengan nilai contoh di pelayar)
  const shown = tpl.map((t) => {
    const d = t.design as StoredDesign;
    const ok = d?.canvas && typeof d.width === "number" && typeof d.height === "number";
    return {
      id: t.id,
      name: t.name,
      premium: t.premium,
      category: t.category,
      thumb: t.thumb?.startsWith("data:image/") ? t.thumb : null,
      preview: ok ? { canvas: d.canvas as Record<string, unknown>, width: d.width, height: d.height } : null,
    };
  });
  const fontList = await fontsFor(shown.flatMap((t) => (t.preview ? [t.preview.canvas] : [])));

  const biz = settings.perniagaan;
  const wa = biz.whatsapp.replace(/\D/g, "").replace(/^0/, "60");
  return {
    year: new Date().getFullYear(),
    brand: biz.namaJenama,
    templates: shown,
    fonts: fontList,
    sample: Object.fromEntries(FIELDS.map((f) => [f.key, f.sample])) as Record<string, string>,
    categories: cats,
    plans: pkgs.map((p) => ({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      price: p.priceCents / 100,
      comparePrice: p.comparePriceCents ? p.comparePriceCents / 100 : undefined,
      duration: `Aktif ${durationLabel(p.activeDays)}`,
      featured: p.featured,
      features: p.features,
    })),
    demo: demo.length ? { slug: DEMO_SLUG, templateId: demo[0].id } : null,
    contact: {
      whatsapp: wa.length >= 10 ? `https://wa.me/${wa}` : null,
      email: biz.emelSokongan || null,
      phone: biz.telefon || null,
      company: biz.namaSyarikat || null,
      ssm: biz.noSsm || null,
      address: biz.alamat || null,
      social: [
        { label: "Instagram", url: biz.instagram },
        { label: "Facebook", url: biz.facebook },
        { label: "TikTok", url: biz.tiktok },
      ].filter((s) => s.url),
    },
  };
}

export type LandingData = Awaited<ReturnType<typeof getLandingData>>;
