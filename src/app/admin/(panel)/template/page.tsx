import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { TemplateCard } from "@/components/admin/template-card";
import { TemplateFilters } from "@/components/admin/template-filters";
import { listCategories, listTemplates, templateCounts } from "@/lib/templates";

export const metadata: Metadata = { title: "Template · Ecard Kotakia" };

export default function TemplatesPage({ searchParams }: PageProps<"/admin/template">) {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        eyebrow="Studio Design"
        title="Template"
        description="Template kad jemputan yang pelanggan boleh pilih. Hanya template diterbitkan dipaparkan kepada pelanggan."
        actions={
          <Link
            href="/admin/editor"
            className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft"
          >
            <Plus className="size-4 text-gold-400" />
            Template Baru
          </Link>
        }
      />
      <Suspense fallback={<LoadingGrid />}>
        <TemplatesView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function TemplatesView({ searchParams }: Pick<PageProps<"/admin/template">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const filter = { status: one(sp.status), category: one(sp.kategori), q: one(sp.q).trim() };

  const [counts, categories, list] = await Promise.all([templateCounts(), listCategories(), listTemplates(filter)]);
  const filtered = Boolean(filter.status || filter.category || filter.q);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryTile label="Jumlah Template" value={String(counts.total)} note="semua status" />
        <SummaryTile label="Diterbitkan" value={String(counts.published)} note="dilihat pelanggan" />
        <SummaryTile label="Draf" value={String(counts.draft)} note="belum diterbitkan" />
        <SummaryTile label="Diarkib" value={String(counts.archived)} note="tidak dijual lagi" />
      </div>

      <TemplateFilters categories={categories} counts={counts} current={filter} />

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
          <p className="font-serif text-2xl font-semibold">{filtered ? "Tiada template ditemui" : "Belum ada template"}</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {filtered
              ? "Cuba tukar tapisan atau kata carian."
              : "Cipta template pertama dalam Editor Design. Simpan, kemudian terbitkan supaya pelanggan boleh memilihnya."}
          </p>
          {!filtered && (
            <Link
              href="/admin/editor"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Plus className="size-4 text-gold-400" /> Buka Editor Design
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((t) => (
            <TemplateCard
              key={t.id}
              template={{ ...t, updatedAt: t.updatedAt.toISOString() }}
              categories={categories}
            />
          ))}
        </div>
      )}
    </>
  );
}

function LoadingGrid() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    </div>
  );
}
