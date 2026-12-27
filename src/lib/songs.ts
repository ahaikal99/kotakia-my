import "server-only";
import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { songs } from "@/db/schema";
import { requireAdmin } from "./auth";
import { fileUrl } from "./storage";

// Bilangan kad yang memilih lagu ini (cards.details->>'songId')
const usage = sql<number>`(select count(*)::int from "cards" c where c."details"->>'songId' = "songs"."id"::text)`;

export async function listSongs() {
  await requireAdmin();
  const rows = await db
    .select({
      id: songs.id,
      title: songs.title,
      artist: songs.artist,
      storageKey: songs.storageKey,
      mimeType: songs.mimeType,
      sizeBytes: songs.sizeBytes,
      durationSec: songs.durationSec,
      isActive: songs.isActive,
      usage,
    })
    .from(songs)
    .orderBy(desc(songs.createdAt));
  return rows.map(({ storageKey, ...r }) => ({ ...r, url: fileUrl(storageKey) }));
}

export type SongRow = Awaited<ReturnType<typeof listSongs>>[number];
