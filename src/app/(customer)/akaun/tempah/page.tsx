import type { Metadata } from "next";
import Link from "next/link";
import { Crown } from "lucide-react";
import { PageHeader } from "@/components/customer/ui";
import { PreviewFonts, TemplatePreview } from "@/components/landing/template-preview";
import { Steps } from "@/components/customer/steps";
import { listBookableTemplates, SAMPLE_VALUES } from "@/lib/booking";
import { requireCustomer } from "@/lib/customer";
import { fontsFor } from "@/lib/design-fonts";

export const metadata: Metadata = { title: "Tempah Kad" };

export default async function BookPage({ searchParams }: PageProps<"/akaun/tempah">) {
  await requireCustomer();
  const [all, sp] = await Promise.all([listBookableTemplates(), searchParams]);
  const cat = typeof sp.kategori === "string" ? sp.kategori : "";
  const cats = [...new Map(all.filter((t) => t.categorySlug).map((t) => [t.categorySlug!, t.category!])).entries()];
  const shown = cat ? all.filter((t) => t.categorySlug === cat) : all;
  const fonts = await fontsFor(shown.flatMap((t) => (t.preview ? [t.preview.canvas] : [])));

  return (
    <div className="space-y-6">
      <PreviewFonts fonts={fonts} />
      <Steps current={1} />
      <PageHeader eyebrow="Tempah kad" title="Pilih template" description="Pilih design yang anda suka. Teks contoh akan diganti dengan maklumat majlis anda." />
      {cats.length > 1 && (
        <nav aria-label="Kategori" className="flex flex-wrap gap-2">
          {[["", "Semua"] as const, ...cats].map(([slug, name]) => (
            <Link
              key={slug || "semua"}
              href={slug ? `/akaun/tempah?kategori=${slug}` : "/akaun/tempah"}
              aria-current={cat === slug ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-medium ring-1 transition ${cat === slug ? "bg-ink text-white ring-ink" : "bg-white text-ink-soft ring-line hover:ring-gold-300"}`}
            >
              {name}
            </Link>
          ))}
        </nav>
      )}
      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white py-16 text-center text-sm text-muted">Tiada template untuk kategori ini lagi.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((t) => (
            <Link key={t.id} href={`/akaun/tempah/${t.id}`} className="group">
              <div className="relative aspect-[9/16] overflow-clip rounded-2xl bg-gold-50 shadow-md ring-1 ring-line transition group-hover:shadow-xl group-hover:ring-gold-300">
                <TemplatePreview preview={t.preview} thumb={t.thumb} fonts={fonts} sample={SAMPLE_VALUES} alt={`Template ${t.name}`} className="size-full" />
                {t.premium && (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-gold-200">
                    <Crown className="size-3" /> Premium
                  </span>
                )}
                <span className="absolute inset-x-3 bottom-3 translate-y-2 rounded-xl bg-ink py-2.5 text-center text-sm font-semibold text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                  Pilih template ini
                </span>
              </div>
              <p className="mt-2.5 font-semibold">{t.name}</p>
              {t.category && <p className="text-sm text-muted">{t.category}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
