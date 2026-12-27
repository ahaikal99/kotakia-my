import { StaticCanvas } from "fabric";
import { deriveTheme } from "@/components/card-app/theme";
import { DEFAULT_ANIM } from "@/lib/card-animation";
import { makeShape, place, text } from "./fabric-utils";
import { buttonParts, makeButton } from "./button";
import { makeSlot } from "./slot";

type Json = Record<string, unknown>;

export type PagePreset = "tentatif" | "ucapan" | "doa" | "galeri" | "video" | "ucapan-tetamu" | "penutup" | "blank";

export const PAGE_PRESETS: { id: PagePreset; label: string; desc: string }[] = [
  { id: "tentatif", label: "Tentatif majlis", desc: "Aturcara ikut masa" },
  { id: "ucapan", label: "Kata alu-aluan", desc: "Jemputan daripada ibu bapa" },
  { id: "doa", label: "Doa pengantin", desc: "Doa dalam Arab & terjemahan" },
  { id: "galeri", label: "Galeri gambar", desc: "Gambar dimuat naik oleh pelanggan" },
  { id: "video", label: "Video pra-perkahwinan", desc: "Video YouTube / Vimeo pelanggan" },
  { id: "ucapan-tetamu", label: "Ucapan tetamu", desc: "Papar ucapan & doa daripada tetamu" },
  { id: "penutup", label: "Penutup", desc: "Ucapan terima kasih" },
  { id: "blank", label: "Halaman kosong", desc: "Latar & bingkai sahaja" },
];

// Halaman baharu mewarisi latar & hiasan berkunci (bingkai) dari halaman utama supaya serasi
async function base(W: number, H: number, main: Json) {
  const sc = new StaticCanvas(document.createElement("canvas"), { width: W, height: H, enableRetinaScaling: false });
  const objects = Array.isArray(main.objects) ? (main.objects as Json[]).filter((o) => o.locked === true) : [];
  await sc.loadFromJSON({ ...main, objects });
  const theme = deriveTheme(main);
  return { sc, ink: theme.dark ? "#f4eee3" : "#1c1914", accent: theme.accent, onAccent: theme.onAccent };
}

async function finish(sc: StaticCanvas) {
  const json = sc.toJSON();
  await sc.dispose();
  return json as Json;
}

export async function buildPageJson(preset: PagePreset, W: number, H: number, main: Json) {
  const { sc, ink, accent } = await base(W, H, main);
  const cx = W / 2;
  const heading = (s: string, y: number) => ({ obj: text(s, W, { size: 120, font: "Great Vibes", fill: ink, name: "Tajuk halaman" }), x: cx, y });
  const divider = (y: number) => ({ obj: makeShape("divider", accent), x: cx, y });

  if (preset === "tentatif") {
    const rows: [string, string][] = [
      ["11:00 pagi", "Ketibaan tetamu"],
      ["12:30 tengah hari", "Ketibaan pengantin"],
      ["1:00 petang", "Jamuan makan beradab"],
      ["2:30 petang", "Sesi bergambar"],
      ["4:00 petang", "Majlis bersurai"],
    ];
    place(sc, [
      { obj: text("ATURCARA", W, { size: 40, font: "Montserrat", weight: "600", spacing: 500, fill: accent }), x: cx, y: H * 0.14 },
      heading("Tentatif Majlis", H * 0.21),
      divider(H * 0.28),
      ...rows.flatMap(([t, a], i) => [
        { obj: text(t, W, { size: 34, font: "Montserrat", weight: "600", spacing: 100, fill: accent, name: `Masa ${i + 1}` }), x: cx, y: H * (0.35 + i * 0.105) },
        { obj: text(a, W, { size: 50, font: "Cormorant Garamond", weight: "600", fill: ink, name: `Acara ${i + 1}` }), x: cx, y: H * (0.385 + i * 0.105) },
      ]),
      divider(H * 0.88),
    ]);
  }

  if (preset === "ucapan") {
    place(sc, [
      { obj: text("Assalamualaikum w.b.t.", W, { size: 64, font: "Cormorant Garamond", weight: "600", fill: ink }), x: cx, y: H * 0.2 },
      divider(H * 0.26),
      { obj: text("Dengan penuh rasa kesyukuran ke hadrat Ilahi, kami", W, { size: 38, font: "Lora", style: "italic", width: W * 0.75, fill: ink }), x: cx, y: H * 0.33 },
      { obj: text("{{nama_ibu_bapa}}", W, { size: 54, font: "Cormorant Garamond", weight: "700", width: W * 0.8, fill: ink, name: "Nama ibu bapa" }), x: cx, y: H * 0.41 },
      { obj: text("dengan segala hormatnya menjemput Dato' / Datin / Tuan / Puan / Encik / Cik ke majlis perkahwinan anakanda kesayangan kami", W, { size: 38, font: "Lora", style: "italic", width: W * 0.75, fill: ink }), x: cx, y: H * 0.5 },
      { obj: text("{{nama_pengantin_lelaki}}", W, { size: 96, font: "Great Vibes", width: W * 0.9, fill: ink, name: "Nama pengantin lelaki" }), x: cx, y: H * 0.62 },
      { obj: text("&", W, { size: 80, font: "Cormorant Garamond", style: "italic", fill: accent }), x: cx, y: H * 0.69 },
      { obj: text("{{nama_pengantin_perempuan}}", W, { size: 96, font: "Great Vibes", width: W * 0.9, fill: ink, name: "Nama pengantin perempuan" }), x: cx, y: H * 0.76 },
      divider(H * 0.85),
    ]);
  }

  if (preset === "doa") {
    place(sc, [
      heading("Doa Pengantin", H * 0.17),
      divider(H * 0.24),
      { obj: text("بَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ", W, { size: 66, font: "Amiri", width: W * 0.8, fill: accent, name: "Doa (Arab)" }), x: cx, y: H * 0.36 },
      { obj: text("“Semoga Allah memberkatimu dan memberkati ke atasmu, serta menghimpunkan kamu berdua dalam kebaikan.”", W, { size: 40, font: "Lora", style: "italic", width: W * 0.75, fill: ink, name: "Terjemahan" }), x: cx, y: H * 0.5 },
      { obj: text("(Riwayat Abu Daud & at-Tirmizi)", W, { size: 28, font: "Montserrat", fill: accent }), x: cx, y: H * 0.58 },
      divider(H * 0.65),
      { obj: text("Ya Allah, kurniakanlah kebahagiaan, ketenangan dan kasih sayang yang berkekalan kepada kedua-dua mempelai. Amin.", W, { size: 38, font: "Cormorant Garamond", weight: "600", width: W * 0.72, fill: ink, name: "Doa tambahan" }), x: cx, y: H * 0.75 },
    ]);
  }

  // Halaman kandungan: tajuk + kawasan yang diganti dengan kandungan sebenar di kad tetamu
  if (preset === "galeri" || preset === "video" || preset === "ucapan-tetamu") {
    const c = {
      galeri: { kicker: "KENANGAN KAMI", title: "Galeri", slot: "gallery" as const },
      video: { kicker: "PRA-PERKAHWINAN", title: "Kisah Kami", slot: "video" as const },
      "ucapan-tetamu": { kicker: "DOA & UCAPAN", title: "Ucapan Tetamu", slot: "wishes" as const },
    }[preset];
    const top = preset === "video" ? 0.26 : 0.12;
    place(sc, [
      { obj: text(c.kicker, W, { size: 40, font: "Montserrat", weight: "600", spacing: 500, fill: accent }), x: cx, y: H * top },
      heading(c.title, H * (top + 0.07)),
      divider(H * (top + 0.14)),
      { obj: makeSlot(c.slot, W, H, accent, ink), x: cx, y: preset === "video" ? H * 0.58 : H * 0.6 },
    ]);
  }

  if (preset === "penutup") {
    place(sc, [
      heading("Terima Kasih", H * 0.3),
      divider(H * 0.38),
      { obj: text("Kehadiran dan doa restu Dato' / Datin / Tuan / Puan amatlah kami hargai. Semoga Allah membalas segala kebaikan.", W, { size: 40, font: "Lora", style: "italic", width: W * 0.75, fill: ink }), x: cx, y: H * 0.47 },
      { obj: text("Salam hormat,", W, { size: 36, font: "Montserrat", fill: accent }), x: cx, y: H * 0.6 },
      { obj: text("{{nama_ibu_bapa}}", W, { size: 56, font: "Cormorant Garamond", weight: "700", width: W * 0.8, fill: ink, name: "Nama ibu bapa" }), x: cx, y: H * 0.65 },
    ]);
  }
  return finish(sc);
}

// Sampul siap: nama tetamu + butang "Buka Kad" (seluruh skrin sampul boleh ditekan dalam app)
export async function buildCoverJson(W: number, H: number, main: Json) {
  const { sc, ink, accent, onAccent } = await base(W, H, main);
  const cx = W / 2;
  const btn = makeButton("pill", { accent, text: "Buka Kad" });
  btn.set({ name: "Butang Buka Kad" });
  if (onAccent !== "#ffffff") buttonParts(btn).label.set("fill", onAccent);
  const a = (inId: typeof DEFAULT_ANIM.in, delay: number, extra = {}) => ({ ...DEFAULT_ANIM, in: inId, delay, ...extra });

  const specs = [
    { obj: text("WALIMATULURUS", W, { size: 40, font: "Montserrat", weight: "600", spacing: 500, fill: accent }), x: cx, y: H * 0.22, anim: a("fade", 200) },
    { obj: text("{{nama_pengantin_lelaki}}", W, { size: 110, font: "Great Vibes", width: W * 0.85, fill: ink, name: "Nama pengantin lelaki" }), x: cx, y: H * 0.31, anim: a("wipe", 500, { dur: 1300 }) },
    { obj: text("&", W, { size: 80, font: "Cormorant Garamond", style: "italic", fill: accent }), x: cx, y: H * 0.37, anim: a("zoom-in", 1200) },
    { obj: text("{{nama_pengantin_perempuan}}", W, { size: 110, font: "Great Vibes", width: W * 0.85, fill: ink, name: "Nama pengantin perempuan" }), x: cx, y: H * 0.43, anim: a("wipe", 1400, { dur: 1300 }) },
    { obj: text("{{tarikh_majlis}}", W, { size: 44, font: "Cormorant Garamond", weight: "600", fill: ink, name: "Tarikh majlis" }), x: cx, y: H * 0.51, anim: a("fade", 2200) },
    { obj: text("Kepada", W, { size: 32, font: "Montserrat", spacing: 200, fill: accent }), x: cx, y: H * 0.62, anim: a("fade", 2500) },
    { obj: text("{{nama_tetamu}}", W, { size: 58, font: "Cormorant Garamond", weight: "700", width: W * 0.8, fill: ink, name: "Nama tetamu" }), x: cx, y: H * 0.67, anim: a("slide-up", 2700) },
    { obj: btn, x: cx, y: H * 0.8, anim: a("pop", 3100, { dur: 700, loop: "pulse", loopDur: 2200 }) },
  ];
  place(sc, specs);
  specs.forEach((s) => s.obj.set("anim", s.anim));
  return finish(sc);
}

// Gambar kecil untuk jalur halaman
export async function renderThumb(json: Json, W: number, H: number, width = 140, quality = 0.7) {
  const sc = new StaticCanvas(document.createElement("canvas"), { width: W, height: H, enableRetinaScaling: false });
  await sc.loadFromJSON(json);
  sc.renderAll();
  const url = sc.toDataURL({ format: "jpeg", quality, multiplier: width / W });
  await sc.dispose();
  return url;
}
