import Link from "next/link";

export default function OrderNotFound() {
  return (
    <div className="rounded-3xl border border-line bg-white px-6 py-16 text-center">
      <h1 className="font-serif text-3xl font-semibold">Pesanan tidak ditemui</h1>
      <p className="mt-2 text-sm text-muted">Pesanan ini tidak wujud atau bukan milik akaun anda.</p>
      <Link href="/akaun/pesanan" className="mt-6 inline-block rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white">
        Kembali ke Pesanan
      </Link>
    </div>
  );
}
