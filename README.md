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

## Animasi kad (Editor Design)

- **Animasi objek**: pilih objek, kemudian bahagian **Animasi** di panel kanan. Pilih animasi masuk (pudar, naik, zum, melantun,
  tulisan tangan, menaip, dll), tempoh, masa mula, dan animasi berulang (terapung, berdenyut, bercahaya, dll).
- **Animasi buka kad**: klik ruang kosong kanvas, kemudian **Animasi kad**. Pilih slaid, pintu, tirai, sampul surat atau pudar.
- **Automatik** memberi animasi kepada semua objek ikut susunan atas ke bawah. Butang **Animasi** di bar atas memaparkan
  pratonton app kad sebenar dalam bingkai telefon.
- Data disimpan dalam JSON design: `anim` pada setiap objek dan `opening` pada design (lihat `src/lib/card-animation.ts`).
  App kad merender objek beranimasi sebagai lapisan berasingan dan menggerakkannya dengan CSS. Tetapan "kurangkan
  gerakan" pada telefon dihormati.

## Halaman, sampul & lagu (Editor Design)

- **Berbilang halaman**: jalur halaman di bawah kanvas, kemudian **+ Halaman**. Pilih Tentatif majlis, Kata alu-aluan,
  Doa pengantin, Penutup atau Halaman kosong (maksimum 10 halaman tambahan). Halaman baharu mewarisi latar & bingkai
  berkunci dari halaman utama. Menu ⋯ pada halaman: nama semula, gandakan, alih, padam. Undo/redo berasingan bagi setiap halaman.
- **Sampul sendiri**: **+ Sampul** untuk design skrin buka kad. Guna medan `{{nama_tetamu}}` (diisi dari pautan `?untuk=Nama`).
  Tetamu tekan di mana-mana pada sampul untuk buka kad. Animasi objek di sampul terus dimainkan.
- **Lagu**: klik ruang kosong kanvas, kemudian **Lagu latar**. Pilih lagu (dari menu Lagu) dan bila ia dimainkan: bila kad dibuka,
  selepas N saat, atau bila tetamu sampai halaman tertentu. Juga boleh pilih saat mula lagu. Lagu khusus kad
  (`cards.details.songId`) mengatasi lagu template.
- Dalam app kad, halaman dipaparkan berturutan (skrol). Animasi setiap halaman bermula bila halaman itu kelihatan.
- Struktur JSON: `canvas` (halaman utama), `pages[]`, `cover`, `opening`, `music` (lihat `src/lib/card-design.ts`).
- **Butang**: tab **Elemen**, kemudian **Butang** (Penuh, Bulat, Garis luar, Lembut). Klik dua kali pada butang untuk tukar teks.
  Di panel kanan: warna, font, saiz, dan **Bila ditekan**: RSVP, lokasi, kalendar, ucapan, hubungi atau pautan web (https sahaja).
  Butang di halaman sampul sentiasa membuka kad. Disimpan sebagai sifat `btn` pada kumpulan (lihat `src/lib/card-button.ts`).

## Landing page (`/`)
- Template **diterbitkan** (maks. 8) dilukis di pelayar dengan nilai contoh (Arif & Najihah), bukan `{{medan}}`.
- Kategori aktif, pakej harga (sama dengan menu Pakej), demo kad `/k/arif-najihah`.
- Butang **Tempah** guna WhatsApp, atau emel jika tiada WhatsApp, daripada **Tetapan → Perniagaan**.
- Data dicache (`src/lib/landing.ts`, tag `landing`) dan dikemas kini bila template, kategori atau tetapan disimpan.

## Akaun pelanggan
- `/daftar`, `/log-masuk`: emel + kata laluan (polisi sama dengan admin), had percubaan setiap IP.
- `/akaun`: Utama (ringkasan, RSVP & ucapan terkini), **Kad Saya**, butiran kad (pautan kongsi, pautan nama tetamu, WhatsApp, papar/sembunyi ucapan, senarai RSVP + CSV), sunting kad, **Pesanan**, **Profil** (maklumat & tukar kata laluan).
- Setiap pertanyaan & action ditapis dengan `userId` pelanggan (`src/lib/customer.ts`, `src/lib/customer-actions.ts`). Proxy melencong `/akaun` tanpa sesi ke `/log-masuk`.
- Akaun admin tidak boleh log masuk di `/log-masuk`, dan pelanggan tidak boleh masuk `/admin`.

## Tempahan & bayaran (pelanggan)
1. `/akaun/tempah`: pilih template (tapis kategori). `/akaun/tempah/[id]`: pilih pakej, nama majlis dan pautan kad (disemak secara langsung).
   Template premium memerlukan pakej yang ada `premium_templates`.
2. Pesanan dicipta dengan nombor berturutan (prefix dari Tetapan, cth: KTK-10001) dan SST dari Tetapan.
3. `/akaun/pesanan/[id]/bayar` → `/gerbang`: **gerbang simulasi** (Luluskan / Gagalkan / Batal). Tiada maklumat bank atau kad diminta.
   Bayaran berjaya: pesanan `paid` dan kad dicipta serta diterbitkan (sekali sahaja, dalam transaksi).
4. `/akaun/pesanan/[id]`: status, garis masa, cuba bayar semula, batal pesanan. `/resit`: resit rasmi, butang **Cetak / simpan PDF**.
- Had tetamu pakej (`packages.max_guests`) dikuatkuasakan semasa RSVP.
- **Produksi:** tetapkan `PAYMENT_MODE=live` untuk mematikan bayaran simulasi, kemudian sambungkan ToyyibPay/Billplz.

## Pembayaran (admin)
`/admin/pembayaran`: setiap percubaan bayar dan pulangan direkod dalam jadual `payments` (migrasi 0007).
- **Transaksi**: tapis mengikut status, jenis, kaedah dan julat tarikh; butiran dan sejarah setiap pesanan; **pulangan penuh** (kad boleh dinyahterbitkan). Pulangan hanya direkod: wang dipindahkan sendiri melalui bank atau gerbang.
- **Menunggu pengesahan**: pindahan bank daripada pelanggan. Sahkan dengan rujukan bank untuk mengaktifkan kad, atau tolak dengan sebab.
- **Tetapan**: kaedah yang dipaparkan kepada pelanggan (FPX, kad, e-Dompet, pindahan bank) dan maklumat akaun bank.
- **Eksport CSV**: `/admin/pembayaran/transaksi.csv` (pulangan bernilai negatif).

## Menu admin (data sebenar)

Semua menu admin membaca terus dari database (`src/lib/admin-data.ts`, tindakan dalam `src/lib/admin-actions.ts`). Tiada lagi data contoh.

- **Dashboard**: hasil bersih bulan ini (bayaran tolak pulangan, zon masa KL), pesanan dibayar, kad diterbitkan, pelanggan baharu, carta 12 bulan, pesanan terkini, template popular dan majlis akan datang.
- **Pesanan**: senarai dengan tapisan status/pakej/tarikh dan eksport CSV. Butiran pesanan membolehkan admin tandakan dibayar secara manual (tunai/pindahan, kad diaktifkan automatik), batalkan dengan sebab, pulangkan wang, simpan nota dalaman dan cetak resit.
- **Pakej & Harga**: cipta, sunting, salin, padam (hanya jika tiada pesanan), hidup/matikan jualan. Sekurang-kurangnya satu pakej mesti dijual. Perubahan terus dipaparkan di landing page.
- **Senarai Pelanggan**: carian (`?cari=`), perbelanjaan, kad dan pesanan. Sekat akaun akan melog keluar pelanggan. Eksport CSV.
- **Kad Aktif**: status (aktif / tidak diterbitkan / majlis berlalu / tamat tempoh), statistik RSVP dan ucapan, terbit atau nyahterbit.
- **RSVP**: semua respons, padam dan eksport CSV (`/admin/rsvp/tetamu.csv?kad=<id>`).
- **Ucapan Tetamu**: luluskan, sembunyikan, abaikan laporan atau padam.
- Lencana menu sisi mengira pesanan menunggu, pindahan bank menunggu pengesahan dan ucapan dilaporkan.

Migrasi `0008` menambah `orders.admin_note`. Jalankan `npm run db:migrate`.

> Subquery berkorelasi dalam Drizzle: gunakan `q(table.column)` dari `src/db/sql.ts` untuk lajur luar. Drizzle menggugurkan nama jadual pada pertanyaan tanpa join, jadi `"id"` akan tersalah rujuk jadual dalam.

## GIF bergerak

GIF yang dimuat naik (Aset & Gambar atau panel Gambar dalam editor) dimainkan dalam editor dan dalam kad tetamu.

- **Editor**: frame dinyahkod dengan WebCodecs `ImageDecoder` dan dilukis ganti elemen gambar (`src/components/editor/gif.ts`). JSON design masih merujuk fail GIF asal. Pelayar tanpa `ImageDecoder` (Safari lama) memaparkan frame pertama sahaja, tetapi kad tetamu tidak terjejas.
- **Kad tetamu**: setiap GIF menjadi lapisan `<img>` sendiri (`render.ts` → `AnimatedDesign`). Kedudukan, saiz, putaran, flip, kelegapan, crop dan animasi masuk/berulang dikekalkan. Penapis, bayang, garisan dan clip path tidak dikenakan pada GIF.
- Thumbnail template dan pratonton landing guna frame pertama.
- Saranan: GIF bawah 1–2 MB (had muat naik 5 MB) supaya kad cepat dibuka di telefon.

> Alamat gambar dalam design disimpan relatif (`/api/files/...`), bukan `http://domain/...`. Ini dibuat oleh `toObject` Fabric yang di-patch dalam `fabric-utils.ts` dan `relativizeSrcs` semasa `saveTemplate`, jadi template boleh dipindah antara local, VPS dan domain lain.
