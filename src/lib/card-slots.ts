// "Kawasan kandungan" dalam design: objek bertanda `slot` yang di kad tetamu diganti
// dengan kandungan sebenar (galeri gambar, video, senarai ucapan). Dikongsi editor, pelayan & app kad.

export type SlotKind = "gallery" | "video" | "wishes";

export const SLOT_KINDS: { id: SlotKind; label: string; hint: string }[] = [
  { id: "gallery", label: "Kawasan galeri", hint: "Gambar daripada pelanggan dipaparkan di sini" },
  { id: "video", label: "Kawasan video", hint: "Video pra-perkahwinan dipaparkan di sini" },
  { id: "wishes", label: "Kawasan ucapan", hint: "Ucapan tetamu dipaparkan di sini" },
];

export const GALLERY_MAX = 12;

export const parseSlot = (v: unknown): SlotKind | null => (v === "gallery" || v === "video" || v === "wishes" ? v : null);

// Jenis kawasan yang digunakan dalam design (semua halaman + sampul)
export function designSlots(design: unknown): SlotKind[] {
  const found = new Set<SlotKind>();
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      const s = parseSlot((v as Record<string, unknown>).slot);
      if (s) found.add(s);
      Object.values(v).forEach(walk);
    }
  };
  walk(design);
  return SLOT_KINDS.map((k) => k.id).filter((k) => found.has(k));
}

// Pautan YouTube / Vimeo -> alamat embed. null jika tidak disokong.
export function videoEmbed(raw: string | undefined | null): string | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www\.|m\.)/, "");
  const yt = (id: string | null | undefined) =>
    id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&modestbranding=1` : null;
  if (host === "youtu.be") return yt(u.pathname.split("/")[1]);
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    if (u.pathname === "/watch") return yt(u.searchParams.get("v"));
    const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
    return yt(m?.[1]);
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/(?:^|\/)(\d{6,12})(?:\/([0-9a-f]{6,20}))?/);
    if (!m) return null;
    return `https://player.vimeo.com/video/${m[1]}${m[2] ? `?h=${m[2]}` : ""}`;
  }
  return null;
}
