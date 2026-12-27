import { Suspense } from "react";

// Halaman kad jemputan awam: kotakia.my/k/{slug}
export default function CardPage({ params }: PageProps<"/k/[slug]">) {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <Suspense fallback={<p className="text-zinc-400">Memuatkan kad...</p>}>
        <CardContent params={params} />
      </Suspense>
    </main>
  );
}

async function CardContent({ params }: Pick<PageProps<"/k/[slug]">, "params">) {
  const { slug } = await params;
  // Nanti: ambil kad + template dari DB berdasarkan slug, kemudian render design
  return (
    <p className="text-zinc-600">
      Kad jemputan: <strong>{slug}</strong> (akan dipaparkan dari template)
    </p>
  );
}
