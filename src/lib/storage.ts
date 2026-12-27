import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// Storan fail tempatan (folder ./storage). Untuk production, tukar fail ini kepada
// Cloudflare R2 / S3. Fungsi lain dalam sistem hanya guna saveFile, readStoredFile,
// deleteFile dan fileUrl.
// Fail runtime (bukan kod): abaikan semasa analisis build Turbopack
const ROOT = path.join(/*turbopackIgnore: true*/ process.cwd(), "storage");

export const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  gif: "image/gif",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
};

function resolveKey(key: string) {
  // Halang laluan seperti ../../etc/passwd
  if (!/^[a-z0-9/_.-]+$/i.test(key) || key.includes("..")) return null;
  const full = path.join(ROOT, key);
  return full.startsWith(ROOT + path.sep) ? full : null;
}

export async function saveFile(folder: "assets" | "fonts" | "songs" | "gallery", data: ArrayBuffer, ext: string) {
  const key = `${folder}/${randomUUID()}.${ext.toLowerCase()}`;
  const full = resolveKey(key)!;
  await mkdir(/*turbopackIgnore: true*/ path.dirname(full), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ full, Buffer.from(data));
  return key;
}

export async function readStoredFile(key: string) {
  const full = resolveKey(key);
  if (!full) return null;
  try {
    return await readFile(/*turbopackIgnore: true*/ full);
  } catch {
    return null;
  }
}

export async function statStoredFile(key: string) {
  const full = resolveKey(key);
  if (!full) return null;
  try {
    const s = await stat(/*turbopackIgnore: true*/ full);
    return s.isFile() ? { size: s.size, full } : null;
  } catch {
    return null;
  }
}

export async function deleteFile(key: string) {
  const full = resolveKey(key);
  if (full) await rm(/*turbopackIgnore: true*/ full, { force: true });
}

export const fileUrl = (key: string) => `/api/files/${key}`;
