import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditorLoader, EditorLoading } from "@/components/editor/editor-loader";
import { listAssets, listFonts } from "@/lib/library";
import { getTemplate, listCategories, type StoredDesign } from "@/lib/templates";
import { listSongs } from "@/lib/songs";

export const metadata: Metadata = { title: "Editor Design · Ecard Kotakia" };

export default function EditorPage({ searchParams }: PageProps<"/admin/editor">) {
  return (
    <Suspense fallback={<EditorLoading />}>
      <EditorData searchParams={searchParams} />
    </Suspense>
  );
}

// ?id=<uuid> buka template sedia ada; tanpa id = template baru
async function EditorData({ searchParams }: Pick<PageProps<"/admin/editor">, "searchParams">) {
  const { id } = await searchParams;
  const templateId = Array.isArray(id) ? id[0] : id;
  const [categories, template, fonts, assets, songs] = await Promise.all([
    listCategories(),
    templateId ? getTemplate(templateId) : Promise.resolve(null),
    listFonts(),
    listAssets(),
    listSongs(),
  ]);
  if (templateId && !template) notFound();

  const design = template?.design as StoredDesign | undefined;
  return (
    <EditorLoader
      categories={categories}
      fonts={fonts.map((f) => ({
        family: f.family,
        label: f.label,
        group: f.group,
        source: f.source,
        googleSpec: f.googleSpec,
        fileUrl: f.fileUrl,
        isActive: f.isActive,
      }))}
      assets={assets.map((a) => ({ id: a.id, name: a.name, kind: a.kind, url: a.url }))}
      songs={songs.filter((x) => x.isActive).map((x) => ({ id: x.id, title: x.title, artist: x.artist, url: x.url, durationSec: x.durationSec }))}
      initial={
        template
          ? {
              id: template.id,
              name: template.name,
              categoryId: template.categoryId,
              status: template.status,
              design: design?.canvas ? design : null,
            }
          : null
      }
    />
  );
}
