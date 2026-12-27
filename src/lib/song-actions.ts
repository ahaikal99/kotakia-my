"use server";

import { refresh, revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cards, songs } from "@/db/schema";
import { requireAdmin } from "./auth";
import { deleteFile } from "./storage";
import type { ActionResult } from "./template-actions";

const id = z.uuid();
const fail = (error: string) => ({ ok: false as const, error });
const done = () => {
  revalidatePath("/admin/lagu");
  refresh();
};

const metaSchema = z.object({
  title: z.string().trim().min(1, "Tajuk lagu diperlukan").max(100, "Tajuk maksimum 100 aksara"),
  artist: z.string().trim().max(100, "Nama artis maksimum 100 aksara"),
});

export async function updateSong(songId: string, input: { title: string; artist: string }): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(songId).success) return fail("ID tidak sah");
  const p = metaSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  const r = await db
    .update(songs)
    .set({ title: p.data.title, artist: p.data.artist || null, updatedAt: sql`now()` })
    .where(eq(songs.id, songId))
    .returning({ id: songs.id });
  if (!r.length) return fail("Lagu tidak ditemui");
  done();
  return { ok: true, data: undefined };
}

export async function setSongActive(songId: string, isActive: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(songId).success) return fail("ID tidak sah");
  await db.update(songs).set({ isActive, updatedAt: sql`now()` }).where(eq(songs.id, songId));
  done();
  return { ok: true, data: undefined };
}

export async function deleteSong(songId: string): Promise<ActionResult> {
  await requireAdmin();
  if (!id.safeParse(songId).success) return fail("ID tidak sah");
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(cards)
    .where(sql`${cards.details}->>'songId' = ${songId}`);
  if (n > 0) return fail(`Lagu ini digunakan oleh ${n} kad. Nyahaktifkan sahaja, atau tukar lagu kad tersebut dahulu.`);
  const [row] = await db.delete(songs).where(eq(songs.id, songId)).returning({ key: songs.storageKey });
  if (row) await deleteFile(row.key);
  done();
  return { ok: true, data: undefined };
}
