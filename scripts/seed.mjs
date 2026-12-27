// Isi data asas (kategori template). Selamat dijalankan berulang kali.
import "dotenv/config";
import postgres from "postgres";
import { randomBytes, scryptSync } from "node:crypto";

const sql = postgres(process.env.DATABASE_URL);

const categories = [
  ["Perkahwinan", "perkahwinan", "Walimatulurus, majlis pertunangan dan resepsi"],
  ["Aqiqah", "aqiqah", "Majlis aqiqah dan cukur jambul"],
  ["Hari Jadi", "hari-jadi", "Parti hari jadi kanak-kanak dan dewasa"],
  ["Korporat", "korporat", "Makan malam syarikat, pelancaran dan seminar"],
  ["Doa Selamat & Tahlil", "doa-selamat", "Kenduri doa selamat, kesyukuran dan tahlil"],
  ["Reunion", "reunion", "Perjumpaan semula alumni dan keluarga"],
];

for (const [i, [name, slug, description]] of categories.entries()) {
  await sql`
    insert into template_categories (name, slug, description, sort_order)
    values (${name}, ${slug}, ${description}, ${i})
    on conflict (slug) do update set description = coalesce(template_categories.description, excluded.description)`;
}

// Font Google asas untuk editor design
const fonts = [
  ["Cormorant Garamond", "Cormorant Garamond", "Serif", "ital,wght@0,400;0,600;0,700;1,400"],
  ["Playfair Display", "Playfair Display", "Serif", "ital,wght@0,400;0,700;1,400"],
  ["Lora", "Lora", "Serif", "ital,wght@0,400;0,700;1,400"],
  ["Great Vibes", "Great Vibes", "Tulisan tangan", null],
  ["Parisienne", "Parisienne", "Tulisan tangan", null],
  ["Dancing Script", "Dancing Script", "Tulisan tangan", "wght@400;700"],
  ["Montserrat", "Montserrat", "Sans", "wght@300;400;600;700"],
  ["Poppins", "Poppins", "Sans", "wght@300;400;600;700"],
  ["Amiri", "Amiri (Arab / Jawi)", "Arab", "wght@400;700"],
];
for (const [i, [family, label, group, spec]] of fonts.entries()) {
  await sql`
    insert into fonts (family, label, "group", source, google_spec, sort_order)
    values (${family}, ${label}, ${group}, 'google', ${spec}, ${i})
    on conflict (family) do nothing`;
}
const [{ f }] = await sql`select count(*)::int as f from fonts`;
console.log(`Font dalam database: ${f}`);

const [{ count }] = await sql`select count(*)::int as count from template_categories`;
console.log(`Kategori dalam database: ${count}`);
// ---------- Akaun admin pertama ----------
// Format hash sama seperti src/lib/password.ts
function hashPassword(password) {
  const N = 16384;
  const salt = randomBytes(16);
  const hash = scryptSync(password.normalize("NFKC"), salt, 64, { N, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${N}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

const adminUser = process.env.ADMIN_USERNAME?.trim().toLowerCase();
const adminPass = process.env.ADMIN_PASSWORD;
const reset = process.argv.includes("--reset-admin");
if (adminUser && adminPass) {
  const [existing] = await sql`select id, password_hash from users where lower(username) = ${adminUser}`;
  if (!existing) {
    await sql`
      insert into users (name, email, username, password_hash, role)
      values ('Admin Kotakia', ${adminUser + "@kotakia.local"}, ${adminUser}, ${hashPassword(adminPass)}, 'admin')`;
    console.log(`Akaun admin "${adminUser}" dicipta.`);
  } else if (reset || !existing.password_hash) {
    await sql`update users set password_hash = ${hashPassword(adminPass)}, role = 'admin' where id = ${existing.id}`;
    // Batalkan semua sesi lama bila kata laluan ditukar
    await sql`delete from sessions where user_id = ${existing.id}`;
    console.log(`Kata laluan admin "${adminUser}" dikemas kini.`);
  } else {
    console.log(`Akaun admin "${adminUser}" sudah wujud (guna --reset-admin untuk tukar kata laluan).`);
  }
} else {
  console.log("ADMIN_USERNAME / ADMIN_PASSWORD tiada dalam .env: akaun admin tidak dicipta.");
}

await sql.end();
