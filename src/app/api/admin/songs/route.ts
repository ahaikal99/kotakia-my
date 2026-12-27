import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { songs } from "@/db/schema";
import { getAdmin } from "@/lib/auth";
import { SONG_EXT, SONG_MAX_BYTES } from "@/lib/song-format";
import { saveFile } from "@/lib/storage";

// Muat naik lagu (fail audio boleh melebihi had 10MB server action, jadi guna route handler).
// Route /api tidak melalui proxy: sesi pentadbir disemak di sini.

const MIME: Record<(typeof SONG_EXT)[number], string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac" };

const meta = z.object({
  title: z.string().trim().min(1, "Tajuk lagu diperlukan").max(100, "Tajuk maksimum 100 aksara"),
  artist: z.string().trim().max(100, "Nama artis maksimum 100 aksara").optional(),
  // Tempoh dikira oleh pelayar (elemen <audio>); hanya untuk paparan
  duration: z.coerce.number().int().min(1).max(60 * 60).optional().catch(undefined),
});

// Semak kandungan sebenar fail, bukan sekadar sambungan nama fail
function sniff(b: Uint8Array): (typeof SONG_EXT)[number] | null {
  const ascii = (from: number, len: number) => String.fromCharCode(...b.subarray(from, from + len));
  if (ascii(4, 4) === "ftyp") return "m4a"; // bekas MP4 (M4A / AAC)
  if (ascii(0, 3) === "ID3") return "mp3";
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return "aac"; // ADTS AAC
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return "mp3"; // bingkai MPEG audio
  return null;
}

const err = (error: string, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  if (!(await getAdmin())) return err("Sesi tamat. Sila log masuk semula.", 401);

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > SONG_MAX_BYTES + 64 * 1024) return err("Fail melebihi 15MB", 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return err("Permintaan tidak sah");
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return err("Tiada fail dipilih");
  if (file.size > SONG_MAX_BYTES) return err("Fail melebihi 15MB", 413);

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(SONG_EXT as readonly string[]).includes(ext)) return err("Format lagu mesti MP3 atau M4A/AAC");

  const p = meta.safeParse({
    title: form.get("title"),
    artist: form.get("artist") || undefined,
    duration: form.get("duration") || undefined,
  });
  if (!p.success) return err(p.error.issues[0].message);

  const data = await file.arrayBuffer();
  const kind = sniff(new Uint8Array(data, 0, Math.min(16, data.byteLength)));
  if (!kind) return err("Fail ini bukan audio MP3 atau M4A/AAC yang sah");

  const key = await saveFile("songs", data, kind);
  const [row] = await db
    .insert(songs)
    .values({
      title: p.data.title,
      artist: p.data.artist || null,
      storageKey: key,
      mimeType: MIME[kind],
      sizeBytes: data.byteLength,
      durationSec: p.data.duration ?? null,
    })
    .returning({ id: songs.id });

  revalidatePath("/admin/lagu");
  return Response.json({ ok: true, data: { id: row.id } });
}
