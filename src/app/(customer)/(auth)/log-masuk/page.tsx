import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CustomerLoginForm } from "@/components/customer/auth-forms";
import { getCustomer } from "@/lib/customer";

export const metadata: Metadata = { title: "Log Masuk · Ecard Kotakia" };

export default function LoginPage({ searchParams }: PageProps<"/log-masuk">) {
  return (
    <>
      <h1 className="font-serif text-4xl font-semibold">Selamat kembali</h1>
      <p className="mt-2 text-sm text-muted">Log masuk untuk mengurus kad jemputan anda.</p>
      <Suspense fallback={<CustomerLoginForm next="/akaun" />}>
        <LoginSection searchParams={searchParams} />
      </Suspense>
    </>
  );
}

// Sudah log masuk: terus ke akaun. ?next= membawa kembali ke halaman asal.
async function LoginSection({ searchParams }: { searchParams: PageProps<"/log-masuk">["searchParams"] }) {
  if (await getCustomer()) redirect("/akaun");
  const { next, tamat } = await searchParams;
  return <CustomerLoginForm next={typeof next === "string" ? next : "/akaun"} expired={tamat === "1"} />;
}
