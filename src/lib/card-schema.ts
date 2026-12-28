import { z } from "zod";
import { GALLERY_MAX, SAMPLE_SCHEDULE, SCHEDULE_MAX } from "./card-slots";

// Maklumat majlis untuk app kad (di luar design): kalendar, lokasi, RSVP, hubungi.
// Disimpan dalam cards.details. Setiap bahagian menu bawah hanya dipaparkan jika ada datanya.
export const cardDetailsSchema = z.object({
  title: z.string().trim().max(120).default(""), // cth: "Walimatulurus Arif & Najihah"
  startsAt: z.iso.datetime({ offset: true }).optional(), // ISO dengan zon waktu
  endsAt: z.iso.datetime({ offset: true }).optional(),
  venue: z
    .object({
      name: z.string().trim().max(120).default(""),
      address: z.string().trim().max(300).default(""),
      lat: z.number().min(-90).max(90).optional(),
      lng: z.number().min(-180).max(180).optional(),
    })
    .optional(),
  contacts: z
    .array(z.object({ name: z.string().trim().max(60), role: z.string().trim().max(60).default(""), phone: z.string().trim().max(20) }))
    .max(6)
    .default([]),
  rsvp: z
    .object({
      enabled: z.boolean().default(true),
      deadline: z.iso.datetime({ offset: true }).optional(),
      maxPax: z.number().int().min(1).max(20).default(5),
    })
    .default({ enabled: true, maxPax: 5 }),
  wishesEnabled: z.boolean().default(true),
  // Galeri: kunci storan gambar yang dimuat naik pelanggan (susunan = susunan paparan)
  gallery: z
    .array(z.string().regex(/^gallery\/[0-9a-f-]{36}\.(jpg|png|webp)$/))
    .max(GALLERY_MAX)
    .catch([])
    .default([]),
  // Tentatif majlis (undefined = belum diisi pelanggan)
  schedule: z
    .array(z.object({ time: z.string().trim().max(40), title: z.string().trim().max(80) }))
    .max(SCHEDULE_MAX)
    .optional()
    .catch(undefined),
  // Pautan video pra-perkahwinan (YouTube / Vimeo)
  video: z.string().trim().max(300).optional(),
  // Lagu latar dari menu Lagu (dimainkan bila tetamu tekan "Buka Kad")
  songId: z.uuid().optional(),
  // Pelanggan memilih "Tanpa lagu": tiada muzik walaupun template ada lagu
  songOff: z.boolean().optional().catch(undefined),
});

export type CardDetails = z.infer<typeof cardDetailsSchema>;

// Maklumat majlis contoh untuk pratonton (admin / editor)
export const SAMPLE_DETAILS: CardDetails = cardDetailsSchema.parse({
  title: "Pratonton Kad",
  startsAt: "2027-01-16T11:00:00+08:00",
  endsAt: "2027-01-16T16:00:00+08:00",
  venue: { name: "Dewan Seri Melati", address: "Persiaran Perbandaran, Seksyen 14, 40000 Shah Alam, Selangor", lat: 3.0733, lng: 101.5185 },
  contacts: [
    { name: "Encik Rahman", role: "Bapa pengantin", phone: "+60123456789" },
    { name: "Puan Salmah", role: "Ibu pengantin", phone: "+60198765432" },
  ],
  rsvp: { enabled: true, maxPax: 5 },
  wishesEnabled: true,
  schedule: SAMPLE_SCHEDULE,
});
