import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { fonts } from "@/db/schema";
import { fontFamilies } from "@/components/card-app/theme";
import { fileUrl } from "./storage";

// Font aktif yang digunakan oleh senarai kanvas design (untuk melukis pratonton di pelayar)
export async function fontsFor(canvases: Record<string, unknown>[]) {
  const families = new Set(canvases.flatMap((c) => fontFamilies(c)));
  if (!families.size) return [];
  const rows = await db
    .select({ family: fonts.family, source: fonts.source, googleSpec: fonts.googleSpec, storageKey: fonts.storageKey })
    .from(fonts)
    .where(eq(fonts.isActive, true));
  return rows
    .filter((f) => families.has(f.family))
    .map((f) => ({ family: f.family, source: f.source, googleSpec: f.googleSpec, fileUrl: f.storageKey ? fileUrl(f.storageKey) : null }));
}
