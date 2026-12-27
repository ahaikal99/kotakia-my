import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardApp } from "@/components/card-app/card-app";
import { getPublicCard } from "@/lib/public-card";

// Halaman kad jemputan awam: kotakia.my/k/{slug}  (pilihan: ?untuk=Nama+Tetamu)
export const viewport: Viewport = { viewportFit: "cover", width: "device-width", initialScale: 1 };

export async function generateMetadata({ params }: PageProps<"/k/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const r = await getPublicCard(slug);
  const title = r.status === "ok" ? r.data.details.title || "Kad Jemputan" : r.status === "expired" ? r.title : "Kad tidak ditemui";
  return {
    title,
    description: r.status === "ok" ? "Anda dijemput! Buka kad untuk RSVP, lokasi & ucapan." : undefined,
    robots: { index: false, follow: false }, // kad peribadi: jangan diindeks enjin carian
  };
}

export default function CardPage({ params, searchParams }: PageProps<"/k/[slug]">) {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-[#0e0c0a]" />}>
      <CardContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CardContent({ params, searchParams }: PageProps<"/k/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const r = await getPublicCard(slug);
  if (r.status === "missing") notFound();
  if (r.status === "expired") {
    return (
      <main className="fixed inset-0 flex flex-col items-center justify-center bg-cream px-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-700">Kad jemputan</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold">{r.title || "Majlis telah berlalu"}</h1>
        <p className="mt-3 max-w-sm text-sm text-muted">Majlis ini telah berlalu dan kad jemputan tidak lagi aktif. Terima kasih kepada semua tetamu.</p>
      </main>
    );
  }
  const guest = typeof sp.untuk === "string" ? sp.untuk.slice(0, 60) : undefined;
  return <CardApp data={r.data} guest={guest} />;
}
