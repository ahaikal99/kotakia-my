import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardApp } from "@/components/card-app/card-app";
import { getTemplateAppPreview } from "@/lib/public-card";

export const metadata: Metadata = { title: "Pratonton App Kad · Ecard Kotakia" };

// Pratonton template dalam bentuk app kad (data contoh, tiada yang disimpan)
export default function TemplateAppPreview({ params }: PageProps<"/admin/pratonton/[id]">) {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-[#0e0c0a]" />}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: Pick<PageProps<"/admin/pratonton/[id]">, "params">) {
  const { id } = await params;
  const data = await getTemplateAppPreview(id);
  if (!data) notFound();
  return <CardApp data={data} guest="Tetamu Contoh" />;
}
