import "server-only";
import { designSlots } from "./card-slots";
import { cache } from "react";
import { redirect } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { q } from "@/db/sql";
import { db } from "@/db";
import { cards, orders, packages, payments, rsvps, songs, templates, users, wishes } from "@/db/schema";
import { getSessionUser } from "./session";
import { cardDetailsSchema } from "./card-schema";
import { readSettings } from "./settings";
import { parseMusic } from "./card-design";
import { fileUrl } from "./storage";
import type { StoredDesign } from "./templates";
import { FIELDS } from "@/components/editor/constants";

// Lapisan akses data pelanggan. SETIAP pertanyaan ditapis dengan userId pelanggan semasa,
// jadi pelanggan tidak boleh membaca kad atau pesanan orang lain walaupun meneka ID.
export const getCustomer = cache(async () => {
  const user = await getSessionUser();
  return user?.role === "customer" ? user : null;
});

export async function requireCustomer() {
  const me = await getCustomer();
  if (!me) redirect("/log-masuk");
  return me;
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Statistik setiap kad (RSVP & ucapan) dalam satu pertanyaan
const stats = {
  attending: sql<number>`(select count(*)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and ${rsvps.attending})`,
  pax: sql<number>`(select coalesce(sum(${rsvps.pax}), 0)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and ${rsvps.attending})`,
  declined: sql<number>`(select count(*)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and not ${rsvps.attending})`,
  wishes: sql<number>`(select count(*)::int from ${wishes} where ${wishes.cardId} = ${q(cards.id)})`,
  pendingWishes: sql<number>`(select count(*)::int from ${wishes} where ${wishes.cardId} = ${q(cards.id)} and ${wishes.status} = 'pending')`,
};

export type CardState = "draft" | "live" | "past" | "expired";

export async function listMyCards() {
  const me = await requireCustomer();
  const settings = await readSettings();
  const rows = await db
    .select({
      id: cards.id,
      slug: cards.slug,
      details: cards.details,
      isPublished: cards.isPublished,
      eventDate: cards.eventDate,
      templateName: templates.name,
      thumb: templates.thumbnailUrl,
      data: cards.data,
      design: templates.design,
      daysLeft: sql<number | null>`ceil(extract(epoch from (${cards.eventDate} - now())) / 86400)::int`,
      past: sql<boolean>`coalesce(${cards.eventDate} < now(), false)`,
      expired: sql<boolean>`coalesce(${cards.eventDate} + make_interval(days => ${settings.kad.tempohAktifHari}) < now(), false)`,
      ...stats,
    })
    .from(cards)
    .innerJoin(templates, eq(templates.id, cards.templateId))
    .where(eq(cards.userId, me.id))
    .orderBy(desc(cards.createdAt));
  return rows.map(({ details, past, expired, ...r }) => {
    const d = cardDetailsSchema.parse(details ?? {});
    const state: CardState = !r.isPublished ? "draft" : expired ? "expired" : past ? "past" : "live";
    return { ...r, preview: designPreview(r.design), design: undefined, title: d.title || r.templateName, startsAt: d.startsAt ?? null, state };
  });
}

// Kanvas halaman utama untuk dilukis dengan nilai pelanggan
export function designPreview(design: unknown) {
  const d = design as StoredDesign | null;
  return d?.canvas && typeof d.width === "number" && typeof d.height === "number"
    ? { canvas: d.canvas as Record<string, unknown>, width: d.width, height: d.height }
    : null;
}

// Nilai medan untuk pratonton: nilai pelanggan, sandaran nilai contoh supaya tiada {{medan}} kosong
export function previewValues(data: Record<string, string>) {
  return { ...Object.fromEntries(FIELDS.map((f) => [f.key, f.sample])), nama_tetamu: "Tetamu yang dihormati", ...data };
}
export type MyCard = Awaited<ReturnType<typeof listMyCards>>[number];

export async function getMyCard(cardId: string) {
  const me = await requireCustomer();
  if (!uuid.test(cardId)) return null;
  const settings = await readSettings();
  const [card] = await db
    .select({
      id: cards.id,
      slug: cards.slug,
      data: cards.data,
      details: cards.details,
      isPublished: cards.isPublished,
      eventDate: cards.eventDate,
      templateName: templates.name,
      fields: templates.fields,
      thumb: templates.thumbnailUrl,
      design: templates.design,
      past: sql<boolean>`coalesce(${cards.eventDate} < now(), false)`,
      expired: sql<boolean>`coalesce(${cards.eventDate} + make_interval(days => ${settings.kad.tempohAktifHari}) < now(), false)`,
      ...stats,
    })
    .from(cards)
    .innerJoin(templates, eq(templates.id, cards.templateId))
    .where(and(eq(cards.id, cardId), eq(cards.userId, me.id)));
  if (!card) return null;
  const [guestList, wishList] = await Promise.all([
    db
      .select({ id: rsvps.id, name: rsvps.guestName, phone: rsvps.phone, attending: rsvps.attending, pax: rsvps.pax, message: rsvps.message, at: rsvps.createdAt })
      .from(rsvps)
      .where(eq(rsvps.cardId, card.id))
      .orderBy(desc(rsvps.createdAt)),
    db
      .select({ id: wishes.id, name: wishes.guestName, message: wishes.message, status: wishes.status, at: wishes.createdAt })
      .from(wishes)
      .where(eq(wishes.cardId, card.id))
      .orderBy(desc(wishes.createdAt)),
  ]);
  const details = cardDetailsSchema.parse(card.details ?? {});
  const state: CardState = !card.isPublished ? "draft" : card.expired ? "expired" : card.past ? "past" : "live";
  return { ...card, state, design: undefined, templateSongId: parseMusic((card.design as StoredDesign | null)?.music).songId ?? null, slots: designSlots(card.design), preview: designPreview(card.design), details, title: details.title || card.templateName, rsvps: guestList, wishes: wishList, wishCount: card.wishes };
}
export type MyCardDetail = NonNullable<Awaited<ReturnType<typeof getMyCard>>>;

export async function listMyOrders() {
  const me = await requireCustomer();
  return db
    .select({
      id: orders.id,
      orderNo: orders.orderNo,
      amountCents: orders.amountCents,
      status: orders.status,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      packageName: sql<string | null>`coalesce(${orders.packageName}, ${packages.name})`,
      cardTitle: orders.cardTitle,
      templateName: templates.name,
    })
    .from(orders)
    .leftJoin(packages, eq(packages.id, orders.packageId))
    .leftJoin(templates, eq(templates.id, orders.templateId))
    .where(eq(orders.userId, me.id))
    .orderBy(desc(orders.createdAt));
}

export async function getMyOrder(orderId: string) {
  const me = await requireCustomer();
  if (!uuid.test(orderId)) return null;
  const [o] = await db
    .select({
      id: orders.id,
      orderNo: orders.orderNo,
      status: orders.status,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      cancelledAt: orders.cancelledAt,
      packageName: sql<string | null>`coalesce(${orders.packageName}, ${packages.name})`,
      activeDays: packages.activeDays,
      maxGuests: packages.maxGuests,
      cardSlug: orders.cardSlug,
      cardTitle: orders.cardTitle,
      subtotalCents: orders.subtotalCents,
      taxRate: orders.taxRate,
      taxCents: orders.taxCents,
      amountCents: orders.amountCents,
      paymentProvider: orders.paymentProvider,
      paymentMethod: orders.paymentMethod,
      paymentRef: orders.paymentRef,
      refundedAt: sql<Date | null>`(select max(${payments.completedAt}) from ${payments} where ${payments.orderId} = ${q(orders.id)} and ${payments.kind} = 'refund' and ${payments.status} = 'success')`.mapWith(payments.completedAt),
      templateName: templates.name,
      templateThumb: templates.thumbnailUrl,
      cardId: sql<string | null>`(select ${cards.id} from ${cards} where ${cards.orderId} = ${q(orders.id)} limit 1)`,
      liveSlug: sql<string | null>`(select ${cards.slug} from ${cards} where ${cards.orderId} = ${q(orders.id)} limit 1)`,
    })
    .from(orders)
    .leftJoin(packages, eq(packages.id, orders.packageId))
    .leftJoin(templates, eq(templates.id, orders.templateId))
    .where(and(eq(orders.id, orderId), eq(orders.userId, me.id)));
  if (!o) return null;
  const [buyer] = await db.select({ name: users.name, email: users.email, phone: users.phone }).from(users).where(eq(users.id, me.id));
  return { ...o, buyer };
}
export type MyOrder = NonNullable<Awaited<ReturnType<typeof getMyOrder>>>;

export async function getMyProfile() {
  const me = await requireCustomer();
  const [row] = await db
    .select({ name: users.name, email: users.email, phone: users.phone, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, me.id));
  return row;
}

// Tetamu terkini merentas semua kad (untuk halaman Utama)
export async function recentActivity() {
  const me = await requireCustomer();
  const [r, w] = await Promise.all([
    db
      .select({ id: rsvps.id, name: rsvps.guestName, attending: rsvps.attending, pax: rsvps.pax, at: rsvps.createdAt })
      .from(rsvps)
      .innerJoin(cards, eq(cards.id, rsvps.cardId))
      .where(eq(cards.userId, me.id))
      .orderBy(desc(rsvps.createdAt))
      .limit(6),
    db
      .select({ id: wishes.id, name: wishes.guestName, message: wishes.message, status: wishes.status, at: wishes.createdAt })
      .from(wishes)
      .innerJoin(cards, eq(cards.id, wishes.cardId))
      .where(eq(cards.userId, me.id))
      .orderBy(desc(wishes.createdAt))
      .limit(4),
  ]);
  return { rsvps: r, wishes: w };
}

// Pautan "Tempah / Hubungi": WhatsApp, emel, atau seksyen harga di laman utama
export async function contactLink(message: string) {
  const biz = (await readSettings()).perniagaan;
  const wa = biz.whatsapp.replace(/\D/g, "").replace(/^0/, "60");
  if (wa.length >= 10) return `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
  if (biz.emelSokongan) return `mailto:${biz.emelSokongan}?subject=${encodeURIComponent(message)}`;
  return "/#harga";
}

// Lagu yang boleh dipilih pelanggan untuk kad mereka (lagu aktif dari menu Lagu admin)
export async function listSongChoices() {
  await requireCustomer();
  const rows = await db
    .select({ id: songs.id, title: songs.title, artist: songs.artist, durationSec: songs.durationSec, key: songs.storageKey })
    .from(songs)
    .where(eq(songs.isActive, true))
    .orderBy(songs.title);
  return rows.map(({ key, ...r }) => ({ ...r, url: fileUrl(key) }));
}
export type SongChoice = Awaited<ReturnType<typeof listSongChoices>>[number];
