import { requireCustomer } from "@/lib/customer";
import { CustomerShell } from "./shell";

// Semak sesi pelanggan sebelum memaparkan apa-apa kandungan akaun
export async function CustomerGate({ children }: { children: React.ReactNode }) {
  const me = await requireCustomer();
  return <CustomerShell user={{ name: me.name, email: me.email }}>{children}</CustomerShell>;
}
