import { z } from "zod";

// Takrif semua tetapan sistem: bentuk, had dan nilai lalai.
// Digunakan oleh server (pengesahan) dan borang (nilai awal). Tambah kunci baharu di sini sahaja.
const text = (max: number) => z.string().trim().max(max, `Maksimum ${max} aksara`);
const optionalUrl = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "" || /^https?:\/\/[^\s]+\.[^\s]+$/.test(v), "Pautan mesti bermula dengan https://");
const phone = z
  .string()
  .trim()
  .max(20)
  .refine((v) => v === "" || /^\+?[0-9 -]{8,20}$/.test(v), "Nombor telefon tidak sah (cth: 012-345 6789)");

export const settingsSchemas = {
  perniagaan: z.object({
    namaJenama: text(60).min(2, "Nama jenama diperlukan"),
    namaSyarikat: text(120),
    noSsm: text(40),
    emelSokongan: z
      .string()
      .trim()
      .max(120)
      .refine((v) => v === "" || z.email().safeParse(v).success, "Emel tidak sah"),
    telefon: phone,
    whatsapp: phone,
    alamat: text(300),
    lamanWeb: optionalUrl,
    instagram: optionalUrl,
    facebook: optionalUrl,
    tiktok: optionalUrl,
  }),
  kad: z.object({
    tempohAktifHari: z.number().int().min(1, "Minimum 1 hari").max(365, "Maksimum 365 hari"),
    hadTetamuLalai: z.number().int().min(10, "Minimum 10 tetamu").max(10000, "Maksimum 10,000 tetamu"),
    rsvpLalai: z.boolean(),
    ucapanPerluKelulusan: z.boolean(),
    paparJenama: z.boolean(),
  }),
  pesanan: z.object({
    prefixNoPesanan: z
      .string()
      .trim()
      .min(1, "Prefix diperlukan")
      .max(8)
      .regex(/^[A-Z0-9-]+$/, "Prefix hanya huruf besar, nombor dan sengkang"),
    kadarSst: z.number().min(0, "Minimum 0%").max(20, "Maksimum 20%"),
    emelNotifikasi: z
      .string()
      .trim()
      .max(120)
      .refine((v) => v === "" || z.email().safeParse(v).success, "Emel tidak sah"),
    notifikasiPesananBaru: z.boolean(),
  }),
  pembayaran: z
    .object({
      fpx: z.boolean(),
      kad: z.boolean(),
      ewallet: z.boolean(),
      pindahanBank: z.boolean(),
      namaBank: text(60),
      noAkaun: z
        .string()
        .trim()
        .max(30)
        .refine((v) => v === "" || /^[0-9][0-9 -]{5,28}[0-9]$/.test(v), "No. akaun hanya nombor, ruang dan sengkang"),
      namaPemegang: text(120),
      arahan: text(300),
    })
    .superRefine((v, ctx) => {
      if (!v.fpx && !v.kad && !v.ewallet && !v.pindahanBank)
        ctx.addIssue({ code: "custom", path: ["fpx"], message: "Aktifkan sekurang-kurangnya satu kaedah bayaran" });
      if (v.pindahanBank) {
        if (!v.namaBank) ctx.addIssue({ code: "custom", path: ["namaBank"], message: "Nama bank diperlukan untuk pindahan bank" });
        if (!v.noAkaun) ctx.addIssue({ code: "custom", path: ["noAkaun"], message: "No. akaun diperlukan untuk pindahan bank" });
        if (!v.namaPemegang) ctx.addIssue({ code: "custom", path: ["namaPemegang"], message: "Nama pemegang akaun diperlukan" });
      }
    }),
} as const;

export type SettingsKey = keyof typeof settingsSchemas;
export type Settings = { [K in SettingsKey]: z.infer<(typeof settingsSchemas)[K]> };

export const defaultSettings: Settings = {
  perniagaan: {
    namaJenama: "Kotakia",
    namaSyarikat: "",
    noSsm: "",
    emelSokongan: "",
    telefon: "",
    whatsapp: "",
    alamat: "",
    lamanWeb: "",
    instagram: "",
    facebook: "",
    tiktok: "",
  },
  kad: {
    tempohAktifHari: 30,
    hadTetamuLalai: 300,
    rsvpLalai: true,
    ucapanPerluKelulusan: true,
    paparJenama: true,
  },
  pesanan: {
    prefixNoPesanan: "KTK-",
    kadarSst: 0,
    emelNotifikasi: "",
    notifikasiPesananBaru: true,
  },
  pembayaran: {
    fpx: true,
    kad: true,
    ewallet: true,
    pindahanBank: false,
    namaBank: "",
    noAkaun: "",
    namaPemegang: "",
    arahan: "",
  },
};
