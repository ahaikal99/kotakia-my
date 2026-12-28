import { adminBadges } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "./admin-shell";
import { SessionIdle } from "@/components/session-idle";

// Semak sesi pentadbir sebelum memaparkan apa-apa kandungan panel.
// Kandungan halaman (children) hanya dirender selepas semakan lulus.
export async function AdminGate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const b = await adminBadges();
  // Lencana menu sisi: kiraan sebenar yang perlukan tindakan
  const badges: Record<string, number> = { "/admin/pesanan": b.pendingOrders, "/admin/pembayaran": b.awaitingBank, "/admin/ucapan": b.reportedWishes };
  return (
    <AdminShell user={{ name: admin.name, username: admin.username }} badges={badges}>
      {children}
    </AdminShell>
  );
}

export async function EditorGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <SessionIdle loginPath="/admin/login" />
      {children}
    </>
  );
}
