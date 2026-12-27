import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RegisterForm } from "@/components/customer/auth-forms";
import { getCustomer } from "@/lib/customer";

export const metadata: Metadata = { title: "Daftar Akaun · Ecard Kotakia" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="font-serif text-4xl font-semibold">Cipta akaun</h1>
      <p className="mt-2 text-sm text-muted">Percuma. Ambil masa kurang dari satu minit.</p>
      <Suspense fallback={<RegisterForm />}>
        <RegisterSection />
      </Suspense>
    </>
  );
}

async function RegisterSection() {
  if (await getCustomer()) redirect("/akaun");
  return <RegisterForm />;
}
