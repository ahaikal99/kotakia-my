import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/admin/logo";
import { LoginForm } from "@/components/admin/login-form";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Log Masuk Admin · Ecard Kotakia" };

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Panel jenama */}
      <section className="pattern-diamond relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo size={44} tone="light" />

        <Image
          src="/kotakia-logo.png"
          alt=""
          width={520}
          height={520}
          className="pointer-events-none absolute -right-28 top-1/2 -translate-y-1/2 opacity-[0.12]"
        />

        <div className="relative max-w-md">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-gold-400">
            Panel Pentadbir
          </p>
          <h1 className="font-serif text-5xl font-semibold leading-tight text-white">
            Reka kad jemputan yang dikenang sepanjang hayat.
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-white/60">
            Cipta template, urus pesanan dan pantau setiap majlis pelanggan dari satu tempat.
          </p>
        </div>

        <p className="relative text-xs text-white/40">© 2026 Kotakia. Hak cipta terpelihara.</p>
      </section>

      {/* Borang log masuk */}
      <section className="flex items-center justify-center bg-cream px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Logo size={40} />
          </div>

          <h2 className="font-serif text-4xl font-semibold text-ink">Selamat kembali</h2>
          <p className="mt-2 text-sm text-muted">Log masuk ke akaun pentadbir anda.</p>

          <Suspense fallback={<LoginForm next="/admin" />}>
            <LoginSection searchParams={searchParams} />
          </Suspense>

          <p className="mt-10 text-center text-xs text-muted">
            Akses terhad kepada pentadbir Kotakia sahaja.
          </p>
        </div>
      </section>
    </div>
  );
}

// Jika sudah log masuk, terus ke panel. Baca ?next= untuk kembali ke halaman asal.
async function LoginSection({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  if (await getAdmin()) redirect("/admin");
  const { next, tamat } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : "/admin"} expired={tamat === "1"} />;
}
