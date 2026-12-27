import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { MIME_BY_EXT, statStoredFile } from "@/lib/storage";

// Sajikan fail dari storan tempatan: /api/files/assets/<uuid>.png
// Menyokong permintaan Range (206): wajib untuk audio di Safari / iPhone.
export async function GET(req: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const { key } = await ctx.params;
  const joined = key.join("/");
  const file = await statStoredFile(joined);
  if (!file) return new Response("Fail tidak ditemui", { status: 404 });

  const ext = joined.split(".").pop()?.toLowerCase() ?? "";
  const headers = new Headers({
    "Content-Type": MIME_BY_EXT[ext] ?? "application/octet-stream",
    // Nama fail ialah UUID unik, jadi selamat di-cache lama
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
  });
  // SVG boleh mengandungi skrip: halang skrip jika dibuka terus
  if (ext === "svg") headers.set("Content-Security-Policy", "script-src 'none'; sandbox");

  // Nota: Next.js membuang Content-Length daripada respons route handler (dihantar "chunked").
  // Content-Range tetap ada, dan itu yang diperlukan pemain audio. Untuk production, sajikan
  // fail terus dari R2/CDN yang mengendalikan Range sepenuhnya.
  const stream = (start: number, end: number) =>
    Readable.toWeb(createReadStream(/*turbopackIgnore: true*/ file.full, { start, end })) as ReadableStream;

  if (file.size === 0) return new Response(null, { headers });

  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range) {
    let start = range[1] ? Number(range[1]) : NaN;
    let end = range[2] ? Number(range[2]) : file.size - 1;
    if (Number.isNaN(start)) {
      // bytes=-500 : 500 bait terakhir
      start = Math.max(0, file.size - end);
      end = file.size - 1;
    }
    end = Math.min(end, file.size - 1);
    if (start > end || start >= file.size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${file.size}`);
    return new Response(stream(start, end), { status: 206, headers });
  }
  return new Response(stream(0, file.size - 1), { headers });
}
