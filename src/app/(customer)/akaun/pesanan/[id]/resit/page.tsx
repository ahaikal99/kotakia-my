import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/customer/payment";
import { Receipt } from "@/components/customer/receipt";
import { getMyOrder } from "@/lib/customer";
import { readSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Resit" };

export default async function ReceiptPage({ params }: PageProps<"/akaun/pesanan/[id]/resit">) {
  const { id } = await params;
  const [o, settings] = await Promise.all([getMyOrder(id), readSettings()]);
  if (!o) notFound();
  if (o.status !== "paid" && o.status !== "refunded") redirect(`/akaun/pesanan/${o.id}`);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href={`/akaun/pesanan/${o.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Butiran pesanan
        </Link>
        <PrintButton />
      </div>

      <Receipt o={{ ...o, cardSlug: o.liveSlug ?? o.cardSlug }} biz={settings.perniagaan} />
    </div>
  );
}
