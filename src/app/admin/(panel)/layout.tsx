import { Suspense } from "react";
import { AdminGate } from "@/components/admin/admin-gate";
import { AdminShell } from "@/components/admin/admin-shell";

export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <AdminShell user={null}>
          <div className="mx-auto max-w-7xl space-y-6">
            <div className="h-20 w-72 animate-pulse rounded-2xl bg-white" />
            <div className="h-96 animate-pulse rounded-2xl bg-white" />
          </div>
        </AdminShell>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
