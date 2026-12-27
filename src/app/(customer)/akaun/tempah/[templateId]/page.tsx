import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Crown } from "lucide-react";
import { PreviewFonts, TemplatePreview } from "@/components/landing/template-preview";
import { OrderForm } from "@/components/customer/order-form";
import { Steps } from "@/components/customer/steps";
import { getBookableTemplate, SAMPLE_VALUES } from "@/lib/booking";
import { requireCustomer } from "@/lib/customer";
import { fontsFor } from "@/lib/design-fonts";
import { durationLabel, listActivePackages } from "@/lib/packages";
import { readSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Pilih Pakej" };

export default async function BookTemplatePage({ params }: PageProps<"/akaun/tempah/[templateId]">) {
  await requireCustomer();
  const { templateId } = await params;
  const [t, pkgs, settings] = await Promise.all([getBookableTemplate(templateId), listActivePackages(), readSettings()]);
  if (!t) notFound();
  const fonts = await fontsFor(t.preview ? [t.preview.canvas] : []);

  return (
    <div className="space-y-6">
      <PreviewFonts fonts={fonts} />
      <Steps current={2} />
      <Link href="/akaun/tempah" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Tukar template
      </Link>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative mx-auto aspect-[9/16] w-56 overflow-clip rounded-3xl bg-gold-50 shadow-2xl ring-1 shadow-gold-900/15 ring-line lg:w-full">
            <TemplatePreview preview={t.preview} thumb={t.thumb} fonts={fonts} sample={SAMPLE_VALUES} alt={`Template ${t.name}`} className="size-full" eager />
          </div>
          <div className="mt-4 text-center lg:text-left">
            <p className="flex items-center justify-center gap-2 font-serif text-2xl font-semibold lg:justify-start">
              {t.name} {t.premium && <Crown className="size-5 text-gold-600" aria-label="Premium" />}
            </p>
            {t.category && <p className="text-sm text-muted">{t.category}</p>}
          </div>
        </div>
        <div className="min-w-0">
          <h1 className="font-serif text-4xl font-semibold">Pakej & pautan kad</h1>
          <p className="mt-1 mb-6 text-sm text-muted">Selepas bayaran, kad anda terus aktif dan anda boleh mengisi nama, tarikh dan lokasi.</p>
          {pkgs.length === 0 ? (
            <p className="rounded-2xl bg-white p-6 text-sm text-muted">Tiada pakej dijual buat masa ini.</p>
          ) : (
            <OrderForm
              templateId={t.id}
              premium={t.premium}
              taxPercent={settings.pesanan.kadarSst}
              packages={pkgs.map((p) => ({
                id: p.id,
                name: p.name,
                tagline: p.tagline,
                priceCents: p.priceCents,
                comparePriceCents: p.comparePriceCents,
                duration: durationLabel(p.activeDays),
                premiumTemplates: p.premiumTemplates,
                featured: p.featured,
                features: p.features,
              }))}
            />
          )}
        </div>
      </div>
    </div>
  );
}
