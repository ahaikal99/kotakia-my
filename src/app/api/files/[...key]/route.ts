import { MIME_BY_EXT, readStoredFile } from "@/lib/storage";

// Sajikan fail dari storan tempatan: /api/files/assets/<uuid>.png
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const { key } = await ctx.params;
  const joined = key.join("/");
  const file = await readStoredFile(joined);
  if (!file) return new Response("Fail tidak ditemui", { status: 404 });

  const ext = joined.split(".").pop()?.toLowerCase() ?? "";
  const headers = new Headers({
    "Content-Type": MIME_BY_EXT[ext] ?? "application/octet-stream",
    // Nama fail ialah UUID unik, jadi selamat di-cache lama
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
  // SVG boleh mengandungi skrip: halang skrip jika dibuka terus
  if (ext === "svg") headers.set("Content-Security-Policy", "script-src 'none'; sandbox");
  return new Response(new Uint8Array(file), { headers });
}
