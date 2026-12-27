import "server-only";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireAdmin } from "./auth";
import { defaultSettings, settingsSchemas, type Settings, type SettingsKey } from "./settings-schema";

// Baca semua tetapan, gabung dengan nilai lalai (kunci baharu dapat nilai lalai secara automatik)
export async function readSettings(): Promise<Settings> {
  const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
  const out = structuredClone(defaultSettings) as Record<SettingsKey, unknown>;
  for (const r of rows) {
    if (!(r.key in settingsSchemas)) continue;
    const key = r.key as SettingsKey;
    const merged = { ...(defaultSettings[key] as object), ...(r.value as object) };
    const parsed = settingsSchemas[key].safeParse(merged);
    out[key] = parsed.success ? parsed.data : defaultSettings[key];
  }
  return out as Settings;
}

// Untuk panel admin. (Halaman awam kelak boleh guna readSettings untuk maklumat perniagaan.)
export async function getSettings() {
  await requireAdmin();
  return readSettings();
}
