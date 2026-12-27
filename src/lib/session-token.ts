import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Token sesi: <rawak>.<tamat (saat epoch)>.<HMAC-SHA256>
// Tandatangan membolehkan proxy menolak cookie palsu atau tamat tempoh tanpa akses database.
// Pengesahan penuh (sesi masih wujud, belum log keluar, peranan admin) tetap dibuat di server.
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET mesti ditetapkan (sekurang-kurangnya 32 aksara)");
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function newToken(expiresAt: Date) {
  const payload = `${randomBytes(32).toString("base64url")}.${Math.floor(expiresAt.getTime() / 1000)}`;
  return `${payload}.${sign(payload)}`;
}

// checkExpiry: proxy menyemak tarikh luput di sini; di server, SQL now() yang menyemaknya
// (Date.now() tidak dibenarkan semasa render dengan Cache Components).
export function verifyToken(token: string | undefined, checkExpiry = true): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [rand, exp, mac] = parts;
  const expected = Buffer.from(sign(`${rand}.${exp}`));
  const given = Buffer.from(mac);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  return !checkExpiry || Number(exp) * 1000 > Date.now();
}
