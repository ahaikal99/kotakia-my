import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "./admin-shell";

// Semak sesi pentadbir sebelum memaparkan apa-apa kandungan panel.
// Kandungan halaman (children) hanya dirender selepas semakan lulus.
export async function AdminGate({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <AdminShell user={{ name: admin.name, username: admin.username }}>{children}</AdminShell>;
}

export async function EditorGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
