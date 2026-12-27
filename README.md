# Ecard Kotakia

Platform SaaS kad jemputan digital. Next.js 16 (App Router) + TypeScript + Tailwind + Drizzle ORM + PostgreSQL.

## Mula

```bash
cp .env.example .env     # kali pertama sahaja, kemudian tukar password
npm install
npm run db:up            # hidupkan PostgreSQL (Docker)
npm run db:migrate       # cipta jadual
npm run dev              # http://localhost:3000
```

## Scripts database

| Command | Fungsi |
|---|---|
| `npm run db:up` / `db:down` | Hidup / henti container PostgreSQL |
| `npm run db:generate` | Jana fail migration selepas ubah `src/db/schema.ts` |
| `npm run db:migrate` | Jalankan migration ke database |
| `npm run db:studio` | Buka Drizzle Studio (lihat data dalam browser) |

## Struktur

```
src/
  app/
    (admin)/admin/       Panel admin (template, editor design, pesanan)
    (customer)/dashboard Dashboard pelanggan
    k/[slug]/            Halaman kad jemputan awam
    api/health/          Semak sambungan database
  db/
    schema.ts            Skema jadual
    index.ts             Sambungan Drizzle
drizzle/                 Fail migration
```

## Storan fail (aset & font)

Gambar dan font yang dimuat naik disimpan di folder `storage/` (diabaikan oleh git) dan disajikan melalui `/api/files/...`.
Ini sesuai untuk development sahaja. Untuk production, tukar `src/lib/storage.ts` kepada Cloudflare R2 / S3.
Fungsi lain dalam sistem tidak perlu diubah.

SVG yang dimuat naik akan diberi `width`/`height` secara automatik (dari `viewBox`), kerana tanpanya Chrome tidak melukis SVG di kanvas editor.

## Log masuk admin

- Akaun admin pertama dicipta oleh `npm run db:seed` dari `ADMIN_USERNAME` / `ADMIN_PASSWORD` dalam `.env`.
- Tambah admin lain & tukar kata laluan sendiri: menu **Pentadbir** dan **Tetapan → Keselamatan**.
- Terlupa kata laluan (tiada admin lain): ubah `ADMIN_PASSWORD` dalam `.env`, kemudian `npm run db:seed -- --reset-admin` (semua sesi lama dibatalkan).
- `SESSION_SECRET` dalam `.env` wajib (≥ 32 aksara). Menukarnya akan log keluar semua orang.
- Lapisan keselamatan:
  - `src/proxy.ts` menolak cookie palsu atau tamat tempoh (token bertandatangan HMAC).
  - `requireAdmin()` (`src/lib/auth.ts`) menyemak sesi dalam database di setiap halaman admin, fungsi data dan server action.
- Had percubaan log masuk disimpan dalam memori (5 kali gagal / 15 minit). Untuk banyak server, pindahkan ke Redis.

## Tetapan sistem

Tetapan (perniagaan, kad, pesanan) disimpan dalam jadual `settings` sebagai JSON.
Bentuk, had dan nilai lalai ditakrif dalam `src/lib/settings-schema.ts`. Untuk tambah tetapan baharu, tambah di situ dan dalam `FIELDS` di `src/components/admin/settings-form.tsx`.

## App kad tetamu (`/k/[slug]`)

Setiap kad dipaparkan seperti app telefon. Design template ialah skrin utama, dengan menu bawah: Kalendar, Lokasi, **RSVP**, Ucapan dan Hubungi.
Menu hanya muncul jika datanya ada dalam `cards.details` (lihat `src/lib/card-schema.ts`). Warna app diambil secara automatik dari design.

- Kad demo: `npm run db:seed:demo`, kemudian buka `/k/arif-najihah` (tambah `?untuk=Nama` untuk nama tetamu pada sampul).
- Pratonton mana-mana template dalam bentuk app: Template → menu ⋯ → **Pratonton app kad**, atau butang **App** dalam editor.
- Lagu latar: muat naik di **Studio Design → Lagu** (MP3 / M4A, maks 15MB), kemudian set `songId` dalam `cards.details`.
  Lagu bermula bila tetamu tekan "Buka Kad", dijeda bila skrin dikunci, dan boleh dimatikan dengan butang muzik.
- RSVP & ucapan disimpan ke `rsvps` / `wishes`. Ucapan mengikut tetapan "perlu diluluskan" (Tetapan → Kad & Pesanan).
