"use server";

import { refresh, revalidatePath, revalidateTag } from "next/cache";
import { LANDING_TAG } from "./landing-tag";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireAdmin } from "./auth";
import { settingsSchemas, type Settings, type SettingsKey } from "./settings-schema";
import type { ActionResult } from "./template-actions";

export async function saveSettings<K extends SettingsKey>(key: K, value: Settings[K]): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!(key in settingsSchemas)) return { ok: false, error: "Kumpulan tetapan tidak sah" };
  const parsed = settingsSchemas[key].safeParse(value);
  if (!parsed.success) {
    // Kumpul satu mesej bagi setiap medan supaya semua medan salah ditanda serentak
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0] ?? "")] ??= i.message;
    const n = Object.keys(fields).length;
    return { ok: false, error: n > 1 ? `${n} medan perlu dibetulkan.` : parsed.error.issues[0].message, fields };
  }
  await db
    .insert(settings)
    .values({ key, value: parsed.data, updatedBy: me.id })
    .onConflictDoUpdate({ target: settings.key, set: { value: parsed.data, updatedBy: me.id, updatedAt: new Date() } });
  revalidatePath("/admin/tetapan");
  revalidateTag(LANDING_TAG, "max");
  refresh();
  return { ok: true, data: undefined };
}
