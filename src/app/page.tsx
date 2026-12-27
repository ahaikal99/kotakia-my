import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Ecard Kotakia</h1>
      <p className="max-w-md text-zinc-600">
        Kad jemputan digital untuk semua majlis: perkahwinan, aqiqah, hari jadi dan banyak lagi.
      </p>
      <div className="flex gap-3">
        <Link href="/dashboard" className="rounded-lg bg-black px-5 py-2.5 text-white">
          Dashboard Pelanggan
        </Link>
        <Link href="/admin/login" className="rounded-lg border px-5 py-2.5">
          Panel Admin
        </Link>
      </div>
    </main>
  );
}
