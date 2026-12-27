// Data contoh untuk menu Pelanggan, Kad Aktif, RSVP dan Ucapan Tetamu.

// Tarikh rujukan tetap supaya kiraan hari sama di server dan browser
export const TODAY = new Date("2026-12-26T00:00:00+08:00");

export const daysUntil = (iso: string) =>
  Math.round((new Date(`${iso}T00:00:00+08:00`).getTime() - TODAY.getTime()) / 86_400_000);

const BULAN = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
export const tarikh = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
};

// ---------- Pelanggan ----------
export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  state: string;
  joined: string; // ISO
  orders: number;
  cards: number;
  spent: number;
  lastActive: string;
  status: "active" | "inactive" | "blocked";
};

export const customers: Customer[] = [
  { id: "C-2041", name: "Arif & Najihah", email: "arif.najihah@gmail.com", phone: "012-345 6789", state: "Selangor", joined: "2026-12-20", orders: 1, cards: 1, spent: 109, lastActive: "Hari ini", status: "active" },
  { id: "C-2040", name: "Nurul Huda", email: "nurulhuda@yahoo.com", phone: "013-882 1102", state: "Selangor", joined: "2026-12-25", orders: 1, cards: 1, spent: 0, lastActive: "Semalam", status: "active" },
  { id: "C-2039", name: "Hafiz Rahman", email: "hafiz.r@gmail.com", phone: "017-220 9931", state: "Johor", joined: "2026-12-10", orders: 1, cards: 1, spent: 104, lastActive: "2 hari lalu", status: "active" },
  { id: "C-2038", name: "Syarikat Mega Bina", email: "hr@megabina.com.my", phone: "03-7781 2200", state: "Kuala Lumpur", joined: "2026-08-14", orders: 3, cards: 3, spent: 447, lastActive: "2 hari lalu", status: "active" },
  { id: "C-2037", name: "Farah Aqilah", email: "farahaqilah@gmail.com", phone: "011-2345 6677", state: "Pulau Pinang", joined: "2026-12-23", orders: 1, cards: 0, spent: 0, lastActive: "3 hari lalu", status: "inactive" },
  { id: "C-2036", name: "Izzat & Balqis", email: "izzatbalqis@gmail.com", phone: "019-664 2210", state: "Perak", joined: "2026-12-22", orders: 1, cards: 1, spent: 0, lastActive: "3 hari lalu", status: "active" },
  { id: "C-2035", name: "Puan Rosnah", email: "rosnah.kassim@gmail.com", phone: "012-909 1188", state: "Kelantan", joined: "2026-05-02", orders: 2, cards: 2, spent: 78, lastActive: "4 hari lalu", status: "active" },
  { id: "C-2034", name: "Daniel Lim", email: "daniel.lim@outlook.com", phone: "016-778 3344", state: "Sabah", joined: "2026-12-21", orders: 1, cards: 0, spent: 0, lastActive: "5 hari lalu", status: "inactive" },
  { id: "C-2033", name: "Kelab Alumni SMKA", email: "alumni.smka@gmail.com", phone: "013-445 0912", state: "Terengganu", joined: "2026-11-30", orders: 1, cards: 1, spent: 159, lastActive: "6 hari lalu", status: "active" },
  { id: "C-2032", name: "Amirul Hakim", email: "amirulhakim@gmail.com", phone: "018-223 5567", state: "Negeri Sembilan", joined: "2026-12-19", orders: 1, cards: 1, spent: 0, lastActive: "1 minggu lalu", status: "active" },
  { id: "C-2031", name: "Siti Khadijah", email: "sitikhadijah@gmail.com", phone: "014-332 8890", state: "Kedah", joined: "2026-10-11", orders: 2, cards: 2, spent: 98, lastActive: "1 minggu lalu", status: "active" },
  { id: "C-2030", name: "Akaun Spam 01", email: "promo.murah99@mail.ru", phone: "—", state: "—", joined: "2026-12-01", orders: 0, cards: 0, spent: 0, lastActive: "3 minggu lalu", status: "blocked" },
];

// ---------- Kad jemputan ----------
export type CardStatus = "live" | "draft" | "unpaid" | "expired";

export type InviteCard = {
  slug: string;
  title: string;
  owner: string;
  template: string;
  eventType: string;
  eventDate: string; // ISO
  venue: string;
  pkg: string;
  status: CardStatus;
  views: number;
  rsvpYes: number;
  rsvpNo: number;
  wishes: number;
  expires: string; // ISO
  tone: string;
};

export const inviteCards: InviteCard[] = [
  { slug: "arif-najihah", title: "Arif & Najihah", owner: "Arif & Najihah", template: "Songket Emas", eventType: "Perkahwinan", eventDate: "2026-12-27", venue: "Dewan Seri Melati, Shah Alam", pkg: "Premium", status: "live", views: 3210, rsvpYes: 412, rsvpNo: 38, wishes: 186, expires: "2027-06-25", tone: "from-gold-100 to-gold-300" },
  { slug: "aqiqah-humaira", title: "Aqiqah Humaira", owner: "Siti Khadijah", template: "Aqiqah Bunga Pastel", eventType: "Aqiqah", eventDate: "2026-12-28", venue: "Rumah, Alor Setar", pkg: "Asas", status: "live", views: 640, rsvpYes: 86, rsvpNo: 9, wishes: 41, expires: "2027-03-18", tone: "from-rose-50 to-rose-200" },
  { slug: "doa-selamat-rosnah", title: "Doa Selamat & Kesyukuran", owner: "Puan Rosnah", template: "Tahlil & Doa Selamat", eventType: "Doa Selamat", eventDate: "2026-12-29", venue: "Surau Al-Hidayah, Kota Bharu", pkg: "Asas", status: "live", views: 412, rsvpYes: 120, rsvpNo: 4, wishes: 22, expires: "2027-03-22", tone: "from-emerald-50 to-emerald-200" },
  { slug: "megabina-dinner", title: "Majlis Makan Malam Mega Bina", owner: "Syarikat Mega Bina", template: "Korporat Minimal", eventType: "Korporat", eventDate: "2027-01-02", venue: "Hotel Pullman, Kuala Lumpur", pkg: "Bisnes", status: "live", views: 1180, rsvpYes: 230, rsvpNo: 12, wishes: 15, expires: "2027-12-24", tone: "from-stone-100 to-stone-300" },
  { slug: "hafiz-aina", title: "Hafiz & Aina", owner: "Hafiz Rahman", template: "Klasik Hijau Zamrud", eventType: "Perkahwinan", eventDate: "2027-01-03", venue: "Laman Kayangan, Johor Bahru", pkg: "Premium", status: "live", views: 1960, rsvpYes: 298, rsvpNo: 21, wishes: 97, expires: "2027-06-24", tone: "from-emerald-100 to-emerald-300" },
  { slug: "reunion-smka-2007", title: "Reunion SMKA Batch 2007", owner: "Kelab Alumni SMKA", template: "Reunion Retro", eventType: "Reunion", eventDate: "2027-01-24", venue: "Dewan Alumni, Kuala Terengganu", pkg: "Bisnes", status: "live", views: 870, rsvpYes: 154, rsvpNo: 30, wishes: 64, expires: "2027-12-20", tone: "from-amber-100 to-orange-200" },
  { slug: "izzat-balqis", title: "Izzat & Balqis", owner: "Izzat & Balqis", template: "Songket Emas", eventType: "Perkahwinan", eventDate: "2027-01-17", venue: "Dewan Orang Ramai, Ipoh", pkg: "Premium", status: "unpaid", views: 0, rsvpYes: 0, rsvpNo: 0, wishes: 0, expires: "2027-06-23", tone: "from-gold-100 to-gold-300" },
  { slug: "amirul-dina", title: "Amirul & Dina", owner: "Amirul Hakim", template: "Klasik Hijau Zamrud", eventType: "Perkahwinan", eventDate: "2027-01-31", venue: "Seremban", pkg: "Premium", status: "draft", views: 0, rsvpYes: 0, rsvpNo: 0, wishes: 0, expires: "2027-06-19", tone: "from-emerald-100 to-emerald-300" },
  { slug: "megabina-townhall-2026", title: "Town Hall Mega Bina 2026", owner: "Syarikat Mega Bina", template: "Korporat Minimal", eventType: "Korporat", eventDate: "2026-09-12", venue: "Ibu Pejabat, Petaling Jaya", pkg: "Bisnes", status: "expired", views: 940, rsvpYes: 180, rsvpNo: 6, wishes: 0, expires: "2026-12-01", tone: "from-stone-100 to-stone-300" },
];

// ---------- RSVP ----------
export type Rsvp = {
  id: number;
  card: string; // slug
  name: string;
  phone: string;
  attending: boolean;
  pax: number;
  session?: string;
  submitted: string;
};

export const rsvps: Rsvp[] = [
  { id: 1, card: "arif-najihah", name: "Mak Long Zaitun", phone: "012-118 2231", attending: true, pax: 5, session: "Tengah hari", submitted: "26 Dis, 9:12 PG" },
  { id: 2, card: "arif-najihah", name: "Faizal Ismail", phone: "017-339 1022", attending: true, pax: 2, session: "Petang", submitted: "26 Dis, 8:40 PG" },
  { id: 3, card: "arif-najihah", name: "Nadia Kamal", phone: "013-772 0919", attending: false, pax: 0, submitted: "25 Dis, 11:02 PTG" },
  { id: 4, card: "arif-najihah", name: "Keluarga Pak Hamid", phone: "019-220 4413", attending: true, pax: 6, session: "Tengah hari", submitted: "25 Dis, 9:30 PTG" },
  { id: 5, card: "arif-najihah", name: "Rakan Sekerja Petronas", phone: "012-660 2190", attending: true, pax: 8, session: "Petang", submitted: "25 Dis, 4:15 PTG" },
  { id: 6, card: "hafiz-aina", name: "Azlan Shah", phone: "011-2088 4431", attending: true, pax: 3, session: "Tengah hari", submitted: "26 Dis, 7:55 PG" },
  { id: 7, card: "hafiz-aina", name: "Cikgu Rahimah", phone: "013-448 9102", attending: true, pax: 2, session: "Tengah hari", submitted: "25 Dis, 10:20 PTG" },
  { id: 8, card: "hafiz-aina", name: "Wan Syafiq", phone: "016-901 2288", attending: false, pax: 0, submitted: "25 Dis, 6:01 PTG" },
  { id: 9, card: "megabina-dinner", name: "Ir. Tan Wei Ming", phone: "012-288 1903", attending: true, pax: 1, submitted: "24 Dis, 3:30 PTG" },
  { id: 10, card: "megabina-dinner", name: "Pn. Salmah Yusof", phone: "019-551 0831", attending: true, pax: 2, submitted: "24 Dis, 2:12 PTG" },
  { id: 11, card: "aqiqah-humaira", name: "Ustaz Hanafi", phone: "014-882 1120", attending: true, pax: 1, submitted: "25 Dis, 8:00 PG" },
  { id: 12, card: "aqiqah-humaira", name: "Jiran Taman Mutiara", phone: "012-119 7788", attending: true, pax: 12, submitted: "24 Dis, 9:45 PTG" },
  { id: 13, card: "reunion-smka-2007", name: "Hakimi (5 Ibnu Sina)", phone: "017-882 0021", attending: true, pax: 2, submitted: "23 Dis, 10:10 PTG" },
  { id: 14, card: "reunion-smka-2007", name: "Syahirah (5 Al-Biruni)", phone: "013-201 5590", attending: false, pax: 0, submitted: "23 Dis, 9:44 PTG" },
  { id: 15, card: "doa-selamat-rosnah", name: "Keluarga Haji Daud", phone: "019-990 1123", attending: true, pax: 4, submitted: "24 Dis, 5:20 PTG" },
];

// ---------- Ucapan tetamu ----------
export type WishStatus = "shown" | "hidden" | "reported";

export type Wish = {
  id: number;
  card: string;
  name: string;
  message: string;
  time: string;
  status: WishStatus;
  likes: number;
};

export const wishes: Wish[] = [
  { id: 1, card: "arif-najihah", name: "Mak Long Zaitun", message: "Selamat pengantin baru Arif & Najihah. Semoga berkekalan hingga ke jannah, dikurniakan zuriat yang soleh dan solehah. Mak Long doakan dari jauh.", time: "26 Dis, 9:14 PG", status: "shown", likes: 24 },
  { id: 2, card: "arif-najihah", name: "Faizal Ismail", message: "Tahniah bro! Akhirnya sampai juga hari bahagia. Jumpa di majlis nanti.", time: "26 Dis, 8:42 PG", status: "shown", likes: 11 },
  { id: 3, card: "hafiz-aina", name: "Cikgu Rahimah", message: "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fi khair. Cikgu tumpang gembira, Hafiz.", time: "25 Dis, 10:22 PTG", status: "shown", likes: 17 },
  { id: 4, card: "arif-najihah", name: "Promo Murah", message: "Dapatkan pinjaman segera tanpa dokumen!!! Klik pautan bio kami sekarang.", time: "25 Dis, 7:03 PTG", status: "reported", likes: 0 },
  { id: 5, card: "aqiqah-humaira", name: "Ustaz Hanafi", message: "Semoga Humaira membesar menjadi anak yang solehah, penyejuk mata ibu dan ayah.", time: "25 Dis, 8:05 PG", status: "shown", likes: 9 },
  { id: 6, card: "reunion-smka-2007", name: "Hakimi (5 Ibnu Sina)", message: "Tak sabar nak jumpa semua! Dah 20 tahun rupanya. Siapa nak carpool dari KL?", time: "23 Dis, 10:12 PTG", status: "shown", likes: 32 },
  { id: 7, card: "hafiz-aina", name: "Tanpa Nama", message: "Kenapa tak jemput aku sekali?", time: "23 Dis, 1:40 PG", status: "hidden", likes: 0 },
  { id: 8, card: "megabina-dinner", name: "Pn. Salmah Yusof", message: "Terima kasih atas jemputan. Tahniah Mega Bina atas pencapaian tahun ini.", time: "24 Dis, 2:15 PTG", status: "shown", likes: 5 },
  { id: 9, card: "arif-najihah", name: "Akaun Spam", message: "Jual followers murah, 1000 followers RM5 sahaja.", time: "22 Dis, 4:18 PG", status: "reported", likes: 0 },
];

export const cardTitle = (slug: string) => inviteCards.find((c) => c.slug === slug)?.title ?? slug;
