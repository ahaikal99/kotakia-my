import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CardForm } from "@/components/customer/card-form";
import { FIELDS } from "@/components/editor/constants";
import { getMyCard, listSongChoices } from "@/lib/customer";
import { toLocalInput } from "@/lib/format";
import { fileUrl } from "@/lib/storage";
import { SAMPLE_SCHEDULE } from "@/lib/card-slots";

export const metadata: Metadata = { title: "Sunting Kad" };

const human = (k: string) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export default async function EditCardPage({ params }: PageProps<"/akaun/kad/[id]/sunting">) {
  const { id } = await params;
  const [card, songs] = await Promise.all([getMyCard(id), listSongChoices()]);
  if (!card) notFound();
  const d = card.details;
  // Lagu template hanya dikira jika masih aktif; lagu kad yang sudah dinyahaktif kembali ke "Ikut template"
  const templateSong = songs.find((s) => s.id === card.templateSongId) ?? null;
  const song = d.songOff ? "none" : d.songId && songs.some((s) => s.id === d.songId) ? d.songId : "template";
  // Medan teks template (nama tetamu diisi automatik dari pautan, jadi tidak disunting di sini)
  const fields = card.fields
    .filter((k) => k !== "nama_tetamu")
    .map((k) => {
      const f = FIELDS.find((x) => x.key === k);
      const label = f?.label ?? human(k);
      // Medan nama: tiada contoh nama orang sebagai placeholder
      return { key: k, label, placeholder: k.startsWith("nama_") ? `Masukkan ${label.toLowerCase()}` : (f?.sample ?? "") };
    });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={`/akaun/kad/${card.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> {card.title}
      </Link>
      <div>
        <h1 className="font-serif text-4xl font-semibold">Sunting maklumat kad</h1>
        <p className="mt-1 text-sm text-muted">Perubahan terus dilihat oleh tetamu. Pautan kad kekal sama.</p>
      </div>
      <CardForm
        cardId={card.id}
        fields={fields}
        slots={card.slots}
        gallery={d.gallery.map((key) => ({ key, url: fileUrl(key) }))}
        songs={songs}
        templateSong={templateSong}
        initial={{
          values: Object.fromEntries(fields.map((f) => [f.key, card.data[f.key] ?? ""])),
          title: d.title,
          startsAt: toLocalInput(d.startsAt),
          endsAt: toLocalInput(d.endsAt),
          venueName: d.venue?.name ?? "",
          venueAddress: d.venue?.address ?? "",
          contacts: d.contacts.map((c) => ({ name: c.name, role: c.role, phone: c.phone })),
          rsvpEnabled: d.rsvp.enabled,
          rsvpDeadline: toLocalInput(d.rsvp.deadline),
          maxPax: d.rsvp.maxPax,
          wishesEnabled: d.wishesEnabled,
          video: d.video ?? "",
          song,
          // Belum pernah diisi: mula dengan tentatif contoh supaya mudah disunting
          schedule: card.slots.includes("schedule") ? (d.schedule ?? SAMPLE_SCHEDULE) : undefined,
        }}
      />
    </div>
  );
}
