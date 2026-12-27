import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, SummaryTile } from "@/components/admin/card";
import { AdminsManager } from "@/components/admin/admins-manager";
import { listAdmins } from "@/lib/admin-users";

export const metadata: Metadata = { title: "Pentadbir · Ecard Kotakia" };

export default function AdminsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Sistem"
        title="Pentadbir"
        description="Urus siapa yang boleh log masuk ke panel ini. Semua pentadbir mempunyai akses penuh."
      />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>
        <AdminsData />
      </Suspense>
    </div>
  );
}

async function AdminsData() {
  const admins = await listAdmins();
  const active = admins.filter((a) => a.isActive).length;
  const sessions = admins.reduce((n, a) => n + a.activeSessions, 0);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <SummaryTile label="Jumlah Pentadbir" value={String(admins.length)} note="semua akaun admin" />
        <SummaryTile label="Aktif" value={String(active)} note={`${admins.length - active} dinyahaktifkan`} />
        <SummaryTile label="Sesi Log Masuk" value={String(sessions)} note="peranti yang sedang log masuk" />
      </div>
      <AdminsManager admins={admins} />
    </>
  );
}
