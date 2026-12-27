// Kad demo untuk melihat app kad tetamu: /k/arif-najihah  (development sahaja)
// Selamat dijalankan berulang kali: kad demo dikemas kini, bukan ditambah.
import "dotenv/config";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL);
const SLUG = "arif-najihah";

const [tpl] = await sql`select id from templates where name = 'Songket Emas' order by created_at limit 1`;
if (!tpl) {
  console.log('Template "Songket Emas" tiada. Cipta template itu di Editor Design dahulu.');
  await sql.end();
  process.exit(0);
}

const [user] = await sql`
  insert into users (name, email, role) values ('Arif & Najihah (demo)', 'demo.arif.najihah@contoh.test', 'customer')
  on conflict (email) do update set name = excluded.name
  returning id`;

const data = {
  nama_pengantin_lelaki: "Arif",
  nama_pengantin_perempuan: "Najihah",
  tarikh_majlis: "Sabtu, 16 Januari 2027",
  masa_majlis: "11:00 pagi – 4:00 petang",
  lokasi_majlis: "Dewan Seri Melati, Shah Alam",
};
const details = {
  title: "Walimatulurus Arif & Najihah",
  startsAt: "2027-01-16T11:00:00+08:00",
  endsAt: "2027-01-16T16:00:00+08:00",
  venue: {
    name: "Dewan Seri Melati",
    address: "Persiaran Perbandaran, Seksyen 14, 40000 Shah Alam, Selangor",
    lat: 3.0733,
    lng: 101.5185,
  },
  contacts: [
    { name: "Encik Rahman", role: "Bapa pengantin lelaki", phone: "+60123456789" },
    { name: "Puan Salmah", role: "Ibu pengantin perempuan", phone: "+60198765432" },
  ],
  rsvp: { enabled: true, deadline: "2027-01-09T23:59:00+08:00", maxPax: 5 },
  wishesEnabled: true,
};

const [card] = await sql`
  insert into cards (user_id, template_id, slug, data, details, is_published, event_date)
  values (${user.id}, ${tpl.id}, ${SLUG}, ${sql.json(data)}, ${sql.json(details)}, true, ${details.startsAt})
  on conflict (slug) do update set template_id = excluded.template_id, data = excluded.data,
    details = excluded.details, is_published = true, event_date = excluded.event_date
  returning id`;

const [{ n }] = await sql`select count(*)::int as n from wishes where card_id = ${card.id}`;
if (n === 0) {
  await sql`insert into wishes (card_id, guest_name, message, status) values
    (${card.id}, 'Mak Long Zaitun', 'Selamat pengantin baru Arif & Najihah. Semoga berkekalan hingga ke jannah, dikurniakan zuriat yang soleh dan solehah.', 'shown'),
    (${card.id}, 'Faizal Ismail', 'Tahniah bro! Akhirnya sampai juga hari bahagia. Jumpa di majlis nanti.', 'shown'),
    (${card.id}, 'Nadia Kamal', 'Maaf tak dapat hadir. Doakan yang terbaik untuk kalian berdua!', 'shown')`;
  await sql`insert into rsvps (card_id, guest_name, phone, attending, pax) values
    (${card.id}, 'Mak Long Zaitun', '0121182231', true, 5),
    (${card.id}, 'Faizal Ismail', '0173391022', true, 2),
    (${card.id}, 'Nadia Kamal', '0137720919', false, 0)`;
}

console.log(`Kad demo sedia: /k/${SLUG}`);
await sql.end();
