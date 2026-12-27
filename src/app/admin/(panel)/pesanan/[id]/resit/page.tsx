import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/customer/payment";
import { Receipt } from "@/components/customer/receipt";
import { getOrder } from "@/lib/admin-data";
import { readSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Resit · Ecard Kotakia" };

// Salinan resit pelanggan untuk pentadbir (cetak / simpan PDF)
export default function AdminReceiptPage({ params }: PageProps<"/admin/pesanan/[id]/resit">) {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-white" />}>
        <ReceiptView params={params} />
      </Suspense>
    </div>
  );
}

async function ReceiptView({ params }: { params: PageProps<"/admin/pesanan/[id]/resit">["params"] }) {
  const { id } = await params;
  const [o, settings] = await Promise.all([getOrder(id), readSettings()]);
  if (!o) notFound();
  if (o.status !== "paid" && o.status !== "refunded") redirect(`/admin/pesanan/${o.id}`);
  return (
    <>
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href={`/admin/pesanan/${o.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Butiran pesanan
        </Link>
        <PrintButton />
      </div>
      <Receipt o={{ ...o, buyer: { name: o.customerName, email: o.customerEmail, phone: o.customerPhone } }} biz={settings.perniagaan} />
    </>
  );
}
