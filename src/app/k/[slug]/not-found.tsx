import Image from "next/image";

export default function CardNotFound() {
  return (
    <main className="pattern-diamond fixed inset-0 flex flex-col items-center justify-center bg-cream px-8 text-center">
      <Image src="/kotakia-logo.png" alt="" width={56} height={56} className="opacity-80" />
      <h1 className="mt-6 font-serif text-4xl font-semibold">Kad tidak ditemui</h1>
      <p className="mt-3 max-w-sm text-sm text-muted">
        Pautan kad jemputan ini mungkin salah ejaan atau kad belum diterbitkan. Sila semak semula pautan yang anda terima.
      </p>
    </main>
  );
}
