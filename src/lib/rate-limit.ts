import "server-only";
import { headers } from "next/headers";

// Had kadar ringkas dalam memori (satu server). Untuk banyak server, guna Redis.
const buckets = new Map<string, { count: number; until: number }>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

/** Pulang true jika dibenarkan; kira setiap panggilan. */
export function hit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.until) {
    buckets.set(key, { count: 1, until: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= max;
}
