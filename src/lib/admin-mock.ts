// Data contoh untuk paparan dashboard. Akan diganti dengan data sebenar dari database.

export const stats = [
  { label: "Jualan Bulan Ini", value: "RM 18,420", change: 12.5, note: "berbanding Nov" },
  { label: "Pesanan Baru", value: "142", change: 8.2, note: "berbanding Nov" },
  { label: "Kad Aktif", value: "1,286", change: 4.1, note: "berbanding Nov" },
  { label: "Jumlah RSVP", value: "24,930", change: -2.3, note: "berbanding Nov" },
];

export const monthlySales = [
  { month: "Jan", value: 8200 },
  { month: "Feb", value: 9100 },
  { month: "Mac", value: 12400 },
  { month: "Apr", value: 10800 },
  { month: "Mei", value: 14200 },
  { month: "Jun", value: 15600 },
  { month: "Jul", value: 11900 },
  { month: "Ogo", value: 13300 },
  { month: "Sep", value: 12100 },
  { month: "Okt", value: 14800 },
  { month: "Nov", value: 16370 },
  { month: "Dis", value: 18420 },
];

export type OrderStatus = "paid" | "pending" | "failed" | "refunded";

export type Order = {
  id: string;
  customer: string;
  email: string;
  phone: string;
  template: string;
  eventType: string;
  pkg: string;
  pkgPrice: number;
  addons: { name: string; price: number }[];
  promo?: { code: string; amount: number };
  status: OrderStatus;
  method: string;
  provider: "ToyyibPay" | "Billplz";
  ref: string;
  createdAt: string;
  paidAt?: string;
  eventDate: string;
  cardSlug: string;
};

export const orderTotal = (o: Order) =>
  o.pkgPrice + o.addons.reduce((a, b) => a + b.price, 0) - (o.promo?.amount ?? 0);

export const rm = (n: number) =>
  `RM ${n.toLocaleString("en-MY", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const orders: Order[] = [
  { id: "KTK-10482", customer: "Arif & Najihah", email: "arif.najihah@gmail.com", phone: "012-345 6789", template: "Songket Emas", eventType: "Perkahwinan", pkg: "Premium", pkgPrice: 89, addons: [{ name: "Muzik latar", price: 10 }, { name: "URL khas", price: 20 }], promo: { code: "RAYA10", amount: 10 }, status: "paid", method: "FPX · Maybank2u", provider: "ToyyibPay", ref: "TP-8F3K21", createdAt: "25 Dis 2026, 10:42 PG", paidAt: "25 Dis 2026, 10:44 PG", eventDate: "27 Dis 2026", cardSlug: "arif-najihah" },
  { id: "KTK-10481", customer: "Nurul Huda", email: "nurulhuda@yahoo.com", phone: "013-882 1102", template: "Aqiqah Bunga Pastel", eventType: "Aqiqah", pkg: "Asas", pkgPrice: 39, addons: [], status: "pending", method: "FPX · CIMB Clicks", provider: "ToyyibPay", ref: "TP-8F3K19", createdAt: "25 Dis 2026, 9:15 PG", eventDate: "11 Jan 2027", cardSlug: "aqiqah-rayyan" },
  { id: "KTK-10480", customer: "Hafiz Rahman", email: "hafiz.r@gmail.com", phone: "017-220 9931", template: "Klasik Hijau Zamrud", eventType: "Perkahwinan", pkg: "Premium", pkgPrice: 89, addons: [{ name: "Galeri tambahan", price: 15 }], status: "paid", method: "Kad Kredit · Visa", provider: "Billplz", ref: "BP-77X0Q2", createdAt: "24 Dis 2026, 8:30 PTG", paidAt: "24 Dis 2026, 8:31 PTG", eventDate: "3 Jan 2027", cardSlug: "hafiz-aina" },
  { id: "KTK-10479", customer: "Syarikat Mega Bina", email: "hr@megabina.com.my", phone: "03-7781 2200", template: "Korporat Minimal", eventType: "Korporat", pkg: "Bisnes", pkgPrice: 149, addons: [{ name: "RSVP tanpa had", price: 15 }], status: "paid", method: "FPX · Bank Islam", provider: "Billplz", ref: "BP-77X0P8", createdAt: "24 Dis 2026, 3:12 PTG", paidAt: "24 Dis 2026, 3:20 PTG", eventDate: "2 Jan 2027", cardSlug: "megabina-dinner" },
  { id: "KTK-10478", customer: "Farah Aqilah", email: "farahaqilah@gmail.com", phone: "011-2345 6677", template: "Hari Jadi Ceria", eventType: "Hari Jadi", pkg: "Asas", pkgPrice: 39, addons: [], status: "failed", method: "FPX · RHB Now", provider: "ToyyibPay", ref: "TP-8F3J88", createdAt: "23 Dis 2026, 11:05 PG", eventDate: "5 Jan 2027", cardSlug: "farah-21" },
  { id: "KTK-10477", customer: "Izzat & Balqis", email: "izzatbalqis@gmail.com", phone: "019-664 2210", template: "Songket Emas", eventType: "Perkahwinan", pkg: "Premium", pkgPrice: 89, addons: [{ name: "Salam kaut QR", price: 10 }], status: "pending", method: "DuitNow QR", provider: "ToyyibPay", ref: "TP-8F3J71", createdAt: "23 Dis 2026, 9:47 PG", eventDate: "17 Jan 2027", cardSlug: "izzat-balqis" },
  { id: "KTK-10476", customer: "Puan Rosnah", email: "rosnah.kassim@gmail.com", phone: "012-909 1188", template: "Tahlil & Doa Selamat", eventType: "Doa Selamat", pkg: "Asas", pkgPrice: 39, addons: [], status: "paid", method: "FPX · Bank Rakyat", provider: "ToyyibPay", ref: "TP-8F3J60", createdAt: "22 Dis 2026, 4:20 PTG", paidAt: "22 Dis 2026, 4:22 PTG", eventDate: "29 Dis 2026", cardSlug: "doa-selamat-rosnah" },
  { id: "KTK-10475", customer: "Daniel Lim", email: "daniel.lim@outlook.com", phone: "016-778 3344", template: "Moden Monokrom", eventType: "Perkahwinan", pkg: "Premium", pkgPrice: 89, addons: [], status: "refunded", method: "Kad Kredit · Mastercard", provider: "Billplz", ref: "BP-77X0K1", createdAt: "21 Dis 2026, 1:02 PTG", paidAt: "21 Dis 2026, 1:03 PTG", eventDate: "14 Feb 2027", cardSlug: "daniel-mei" },
  { id: "KTK-10474", customer: "Kelab Alumni SMKA", email: "alumni.smka@gmail.com", phone: "013-445 0912", template: "Reunion Retro", eventType: "Reunion", pkg: "Bisnes", pkgPrice: 149, addons: [{ name: "RSVP tanpa had", price: 15 }, { name: "Galeri tambahan", price: 15 }], promo: { code: "KOTAKIA20", amount: 20 }, status: "paid", method: "FPX · Maybank2u", provider: "ToyyibPay", ref: "TP-8F3J22", createdAt: "20 Dis 2026, 10:10 PG", paidAt: "20 Dis 2026, 10:12 PG", eventDate: "24 Jan 2027", cardSlug: "reunion-smka-2007" },
  { id: "KTK-10473", customer: "Amirul Hakim", email: "amirulhakim@gmail.com", phone: "018-223 5567", template: "Klasik Hijau Zamrud", eventType: "Perkahwinan", pkg: "Premium", pkgPrice: 89, addons: [{ name: "Muzik latar", price: 10 }], status: "pending", method: "FPX · Public Bank", provider: "Billplz", ref: "BP-77X0H5", createdAt: "19 Dis 2026, 7:55 PTG", eventDate: "31 Jan 2027", cardSlug: "amirul-dina" },
  { id: "KTK-10472", customer: "Siti Khadijah", email: "sitikhadijah@gmail.com", phone: "014-332 8890", template: "Aqiqah Bunga Pastel", eventType: "Aqiqah", pkg: "Asas", pkgPrice: 39, addons: [{ name: "Muzik latar", price: 10 }], status: "paid", method: "DuitNow QR", provider: "ToyyibPay", ref: "TP-8F3H90", createdAt: "18 Dis 2026, 2:40 PTG", paidAt: "18 Dis 2026, 2:41 PTG", eventDate: "28 Dis 2026", cardSlug: "aqiqah-humaira" },
  { id: "KTK-10471", customer: "Zul & Mira", email: "zulmira@gmail.com", phone: "012-776 4421", template: "Songket Emas", eventType: "Perkahwinan", pkg: "Premium", pkgPrice: 89, addons: [], status: "pending", method: "FPX · Hong Leong", provider: "ToyyibPay", ref: "TP-8F3H77", createdAt: "18 Dis 2026, 11:30 PG", eventDate: "7 Feb 2027", cardSlug: "zul-mira" },
];

export const recentOrders = orders.slice(0, 5).map((o) => ({
  id: o.id,
  customer: o.customer,
  template: o.template,
  pkg: o.pkg,
  amount: rm(orderTotal(o)),
  status: o.status,
  date: o.createdAt.split(",")[0],
}));

// ---------- Pakej & harga ----------
export type Plan = {
  id: string;
  name: string;
  tagline: string;
  price: number;
  comparePrice?: number;
  duration: string;
  active: boolean;
  featured?: boolean;
  sold: number;
  features: string[];
};

export const plans: Plan[] = [
  {
    id: "asas",
    name: "Asas",
    tagline: "Untuk majlis kecil dan sederhana",
    price: 39,
    comparePrice: 49,
    duration: "Aktif 3 bulan",
    active: true,
    sold: 486,
    features: ["1 template pilihan", "RSVP sehingga 200 tetamu", "Peta Waze & Google Maps", "Kiraan detik majlis", "1 kali semakan"],
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "Pilihan paling popular untuk perkahwinan",
    price: 89,
    comparePrice: 119,
    duration: "Aktif 6 bulan",
    active: true,
    featured: true,
    sold: 712,
    features: ["Semua template premium", "RSVP sehingga 1,000 tetamu", "Muzik latar & galeri gambar", "Ucapan tetamu (guestbook)", "Salam kaut QR", "Semakan tanpa had"],
  },
  {
    id: "bisnes",
    name: "Bisnes",
    tagline: "Majlis korporat, reunion dan acara besar",
    price: 149,
    duration: "Aktif 12 bulan",
    active: true,
    sold: 88,
    features: ["Semua ciri Premium", "RSVP tanpa had", "Eksport senarai tetamu (Excel)", "Logo & jenama syarikat", "Sokongan keutamaan"],
  },
  {
    id: "percubaan",
    name: "Percubaan",
    tagline: "Pakej lama, tidak dijual lagi",
    price: 19,
    duration: "Aktif 1 bulan",
    active: false,
    sold: 154,
    features: ["1 template asas", "RSVP sehingga 50 tetamu"],
  },
];

export const addons = [
  { name: "Muzik latar", desc: "Muat naik lagu sendiri atau pilih dari pustaka", price: 10, active: true, sold: 342 },
  { name: "Galeri tambahan", desc: "Sehingga 30 gambar pra-perkahwinan", price: 15, active: true, sold: 128 },
  { name: "URL khas", desc: "Pautan seperti kotakia.my/arif-najihah", price: 20, active: true, sold: 211 },
  { name: "RSVP tanpa had", desc: "Buang had bilangan tetamu", price: 15, active: true, sold: 64 },
  { name: "Salam kaut QR", desc: "Paparkan QR DuitNow untuk sumbangan", price: 10, active: true, sold: 297 },
  { name: "Video jemputan", desc: "Video pendek 30 saat dari design kad", price: 25, active: false, sold: 0 },
];

export const promoCodes = [
  { code: "RAYA10", type: "Tetap", value: "RM 10", used: 84, limit: 200, expires: "31 Jan 2027", active: true },
  { code: "KOTAKIA20", type: "Tetap", value: "RM 20", used: 41, limit: 100, expires: "31 Dis 2026", active: true },
  { code: "PENGANTIN15", type: "Peratus", value: "15%", used: 150, limit: 150, expires: "30 Nov 2026", active: false },
];

export const popularTemplates = [
  { name: "Songket Emas", category: "Perkahwinan", sold: 318, tone: "from-gold-200 to-gold-400" },
  { name: "Klasik Hijau Zamrud", category: "Perkahwinan", sold: 244, tone: "from-emerald-100 to-emerald-300" },
  { name: "Aqiqah Bunga Pastel", category: "Aqiqah", sold: 187, tone: "from-rose-100 to-rose-200" },
  { name: "Korporat Minimal", category: "Korporat", sold: 96, tone: "from-stone-200 to-stone-400" },
];

export const upcomingEvents = [
  { day: "27", month: "Dis", title: "Majlis Perkahwinan Arif & Najihah", place: "Dewan Seri Melati, Shah Alam", rsvp: 412 },
  { day: "28", month: "Dis", title: "Aqiqah Muhammad Rayyan", place: "Rumah, Bangi", rsvp: 86 },
  { day: "02", month: "Jan", title: "Majlis Makan Malam Mega Bina", place: "Hotel Pullman, KL", rsvp: 230 },
];
