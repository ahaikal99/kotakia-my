import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerGate } from "@/components/customer/gate";
import { CustomerShell } from "@/components/customer/shell";

export const metadata: Metadata = { title: { template: "%s · Akaun Kotakia", default: "Akaun Saya · Kotakia" }, robots: { index: false } };

export default function AccountLayout({ children }: LayoutProps<"/akaun">) {
  return (
    <Suspense
      fallback={
        <CustomerShell user={null}>
          <div className="space-y-6">
            <div className="h-16 w-72 animate-pulse rounded-2xl bg-white" />
            <div className="grid gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
            <div className="h-72 animate-pulse rounded-2xl bg-white" />
          </div>
        </CustomerShell>
      }
    >
      <CustomerGate>{children}</CustomerGate>
    </Suspense>
  );
}
