import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { q } from "@/db/sql";
import { db } from "@/db";
import { cards, orders, packages, payments, rsvps, templateCategories, templates, users, wishes } from "@/db/schema";
import { requireAdmin } from "./auth";
import { cardDetailsSchema } from "./card-schema";
import { designPreview, previewValues, type CardState } from "./customer";
import { readSettings } from "./settings";


// Lapisan akses data panel admin (data sebenar). Setiap fungsi menyemak sesi pentadbir.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TZ = sql.raw(`'Asia/Kuala_Lumpur'`);
const monthStart = sql`(date_trunc('month', now() at time zone ${TZ}) at time zone ${TZ})`;

// ---------- Lencana menu sisi ----------
export async function adminBadges() {
  await requireAdmin();
  const [r] = await db
    .select({
      awaitingBank: sql<number>`(select count(*)::int from ${orders} where ${orders.status} = 'pending' and ${orders.paymentMethod} = 'bank')`,
      pendingOrders: sql<number>`(select count(*)::int from ${orders} where ${orders.status} = 'pending')`,
      reportedWishes: sql<number>`(select count(*)::int from ${wishes} where ${wishes.status} = 'reported')`,
    })
    .from(sql`(select 1) as x`);
  return r;
}
export type AdminBadges = Awaited<ReturnType<typeof adminBadges>>;

// ---------- Pesanan ----------
const cardOf = {
  cardId: sql<string | null>`(select ${cards.id} from ${cards} where ${cards.orderId} = ${q(orders.id)} limit 1)`,
  cardSlug: sql<string | null>`coalesce((select ${cards.slug} from ${cards} where ${cards.orderId} = ${q(orders.id)} limit 1), ${orders.cardSlug})`,
};

export async function listOrders() {
  await requireAdmin();
  return db
    .select({
      id: orders.id,
      orderNo: orders.orderNo,
      status: orders.status,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      amountCents: orders.amountCents,
      packageName: sql<string | null>`coalesce(${orders.packageName}, ${packages.name})`,
      cardTitle: orders.cardTitle,
      templateName: templates.name,
      paymentMethod: orders.paymentMethod,
      paymentProvider: orders.paymentProvider,
      paymentRef: orders.paymentRef,
      customerId: users.id,
      customerName: users.name,
      customerEmail: users.email,
      ...cardOf,
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .leftJoin(packages, eq(packages.id, orders.packageId))
    .leftJoin(templates, eq(templates.id, orders.templateId))
    .orderBy(desc(orders.createdAt));
}
export type AdminOrderRow = Awaited<ReturnType<typeof listOrders>>[number];

export async function getOrder(orderId: string) {
  await requireAdmin();
  if (!uuid.test(orderId)) return null;
  const [o] = await db
    .select({
      id: orders.id,
      orderNo: orders.orderNo,
      status: orders.status,
      createdAt: orders.createdAt,
      paidAt: orders.paidAt,
      cancelledAt: orders.cancelledAt,
      subtotalCents: orders.subtotalCents,
      taxRate: orders.taxRate,
      taxCents: orders.taxCents,
      amountCents: orders.amountCents,
      packageName: sql<string | null>`coalesce(${orders.packageName}, ${packages.name})`,
      activeDays: packages.activeDays,
      maxGuests: packages.maxGuests,
      cardTitle: orders.cardTitle,
      templateId: orders.templateId,
      templateName: templates.name,
      paymentMethod: orders.paymentMethod,
      paymentProvider: orders.paymentProvider,
      paymentRef: orders.paymentRef,
      adminNote: orders.adminNote,
      customerId: users.id,
      customerName: users.name,
      customerEmail: users.email,
      customerPhone: users.phone,
      customerSince: users.createdAt,
      customerActive: users.isActive,
      ...cardOf,
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .leftJoin(packages, eq(packages.id, orders.packageId))
    .leftJoin(templates, eq(templates.id, orders.templateId))
    .where(eq(orders.id, orderId));
  if (!o) return null;
  const [history, [card]] = await Promise.all([
    db
      .select({
        id: payments.id,
        kind: payments.kind,
        status: payments.status,
        method: payments.method,
        provider: payments.provider,
        amountCents: payments.amountCents,
        ref: payments.ref,
        note: payments.note,
        createdAt: payments.createdAt,
        completedAt: payments.completedAt,
        actorName: sql<string | null>`(select u.name from ${users} u where u.id = ${q(payments.actorId)})`,
      })
      .from(payments)
      .where(eq(payments.orderId, o.id))
      .orderBy(asc(payments.createdAt)),
    o.cardId
      ? db
          .select({
            isPublished: cards.isPublished,
            details: cards.details,
            data: cards.data,
            design: templates.design,
            thumb: templates.thumbnailUrl,
            attending: sql<number>`(select coalesce(sum(${rsvps.pax}), 0)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and ${rsvps.attending})`,
            wishCount: sql<number>`(select count(*)::int from ${wishes} where ${wishes.cardId} = ${q(cards.id)})`,
          })
          .from(cards)
          .innerJoin(templates, eq(templates.id, cards.templateId))
          .where(eq(cards.id, o.cardId))
      : Promise.resolve([]),
  ]);
  const details = card ? cardDetailsSchema.parse(card.details ?? {}) : null;
  return {
    ...o,
    payments: history,
    card: card
      ? {
          isPublished: card.isPublished,
          title: details?.title || o.cardTitle || "",
          startsAt: details?.startsAt ?? null,
          venue: details?.venue?.name ?? "",
          attending: card.attending,
          wishCount: card.wishCount,
          preview: designPreview(card.design),
          thumb: card.thumb,
          values: previewValues(card.data),
        }
      : null,
  };
}
export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

// ---------- Pakej ----------
export async function listPackagesAdmin() {
  await requireAdmin();
  return db
    .select({
      id: packages.id,
      slug: packages.slug,
      name: packages.name,
      tagline: packages.tagline,
      priceCents: packages.priceCents,
      comparePriceCents: packages.comparePriceCents,
      activeDays: packages.activeDays,
      maxGuests: packages.maxGuests,
      premiumTemplates: packages.premiumTemplates,
      featured: packages.featured,
      sortOrder: packages.sortOrder,
      features: packages.features,
      isActive: packages.isActive,
      sold: sql<number>`(select count(*)::int from ${orders} where ${orders.packageId} = ${q(packages.id)} and ${orders.status} = 'paid')`,
      revenue: sql<number>`(select coalesce(sum(${orders.amountCents}), 0)::int from ${orders} where ${orders.packageId} = ${q(packages.id)} and ${orders.status} = 'paid')`,
      orderCount: sql<number>`(select count(*)::int from ${orders} where ${orders.packageId} = ${q(packages.id)})`,
    })
    .from(packages)
    .orderBy(asc(packages.sortOrder), asc(packages.priceCents));
}
export type AdminPackage = Awaited<ReturnType<typeof listPackagesAdmin>>[number];

// ---------- Pelanggan ----------
export async function listCustomers() {
  await requireAdmin();
  const [list, cardRows, orderRows] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        isActive: users.isActive,
        createdAt: users.createdAt,
        lastLoginAt: users.lastLoginAt,
        orderCount: sql<number>`(select count(*)::int from ${orders} where ${orders.userId} = ${q(users.id)})`,
        spentCents: sql<number>`(select coalesce(sum(${orders.amountCents}), 0)::int from ${orders} where ${orders.userId} = ${q(users.id)} and ${orders.status} = 'paid')`,
        cardCount: sql<number>`(select count(*)::int from ${cards} where ${cards.userId} = ${q(users.id)})`,
      })
      .from(users)
      .where(eq(users.role, "customer"))
      .orderBy(desc(users.createdAt)),
    db
      .select({ id: cards.id, userId: cards.userId, slug: cards.slug, details: cards.details, isPublished: cards.isPublished, templateName: templates.name })
      .from(cards)
      .innerJoin(templates, eq(templates.id, cards.templateId))
      .orderBy(desc(cards.createdAt)),
    db
      .select({ id: orders.id, userId: orders.userId, orderNo: orders.orderNo, status: orders.status, amountCents: orders.amountCents, packageName: orders.packageName, createdAt: orders.createdAt })
      .from(orders)
      .orderBy(desc(orders.createdAt)),
  ]);
  return list.map((u) => ({
    ...u,
    cards: cardRows
      .filter((c) => c.userId === u.id)
      .map((c) => {
        const d = cardDetailsSchema.parse(c.details ?? {});
        return { id: c.id, slug: c.slug, title: d.title || c.templateName, startsAt: d.startsAt ?? null, isPublished: c.isPublished };
      }),
    orders: orderRows.filter((o) => o.userId === u.id),
  }));
}
export type AdminCustomer = Awaited<ReturnType<typeof listCustomers>>[number];

// ---------- Kad ----------
export async function listCardsAdmin() {
  await requireAdmin();
  const settings = await readSettings();
  const rows = await db
    .select({
      id: cards.id,
      slug: cards.slug,
      details: cards.details,
      data: cards.data,
      isPublished: cards.isPublished,
      createdAt: cards.createdAt,
      templateName: templates.name,
      categoryName: templateCategories.name,
      design: templates.design,
      thumb: templates.thumbnailUrl,
      ownerName: users.name,
      ownerEmail: users.email,
      packageName: sql<string | null>`(select coalesce(${orders.packageName}, '') from ${orders} where ${orders.id} = ${q(cards.orderId)})`,
      orderId: cards.orderId,
      eventAt: sql<Date | null>`coalesce(${cards.eventDate}, nullif(${cards.details}->>'startsAt', '')::timestamptz)`.mapWith(cards.eventDate),
      daysLeft: sql<number | null>`ceil(extract(epoch from (coalesce(${cards.eventDate}, nullif(${cards.details}->>'startsAt', '')::timestamptz) - now())) / 86400)::int`,
      expired: sql<boolean>`coalesce(coalesce(${cards.eventDate}, nullif(${cards.details}->>'startsAt', '')::timestamptz) + make_interval(days => ${settings.kad.tempohAktifHari}) < now(), false)`,
      attending: sql<number>`(select count(*)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and ${rsvps.attending})`,
      pax: sql<number>`(select coalesce(sum(${rsvps.pax}), 0)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and ${rsvps.attending})`,
      declined: sql<number>`(select count(*)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and not ${rsvps.attending})`,
      wishCount: sql<number>`(select count(*)::int from ${wishes} where ${wishes.cardId} = ${q(cards.id)})`,
    })
    .from(cards)
    .innerJoin(templates, eq(templates.id, cards.templateId))
    .leftJoin(templateCategories, eq(templateCategories.id, templates.categoryId))
    .innerJoin(users, eq(users.id, cards.userId))
    .orderBy(desc(cards.createdAt));
  return rows.map(({ details, design, data, expired, ...r }) => {
    const d = cardDetailsSchema.parse(details ?? {});
    const past = r.daysLeft !== null && r.daysLeft < 0;
    const state: CardState = !r.isPublished ? "draft" : expired ? "expired" : past ? "past" : "live";
    return { ...r, state, title: d.title || r.templateName, venue: d.venue?.name || d.venue?.address || "", preview: designPreview(design), values: previewValues(data) };
  });
}
export type AdminCard = Awaited<ReturnType<typeof listCardsAdmin>>[number];

// ---------- RSVP & ucapan ----------
export async function listRsvpsAdmin() {
  await requireAdmin();
  return db
    .select({
      id: rsvps.id,
      cardId: rsvps.cardId,
      cardSlug: cards.slug,
      cardTitle: sql<string>`coalesce(nullif(${cards.details}->>'title', ''), ${templates.name})`,
      name: rsvps.guestName,
      phone: rsvps.phone,
      attending: rsvps.attending,
      pax: rsvps.pax,
      message: rsvps.message,
      createdAt: rsvps.createdAt,
    })
    .from(rsvps)
    .innerJoin(cards, eq(cards.id, rsvps.cardId))
    .innerJoin(templates, eq(templates.id, cards.templateId))
    .orderBy(desc(rsvps.createdAt));
}
export type AdminRsvp = Awaited<ReturnType<typeof listRsvpsAdmin>>[number];

export async function listWishesAdmin() {
  await requireAdmin();
  return db
    .select({
      id: wishes.id,
      cardId: wishes.cardId,
      cardSlug: cards.slug,
      cardTitle: sql<string>`coalesce(nullif(${cards.details}->>'title', ''), ${templates.name})`,
      ownerName: users.name,
      name: wishes.guestName,
      message: wishes.message,
      status: wishes.status,
      createdAt: wishes.createdAt,
    })
    .from(wishes)
    .innerJoin(cards, eq(cards.id, wishes.cardId))
    .innerJoin(templates, eq(templates.id, cards.templateId))
    .innerJoin(users, eq(users.id, cards.userId))
    .orderBy(desc(wishes.createdAt));
}
export type AdminWish = Awaited<ReturnType<typeof listWishesAdmin>>[number];

// ---------- Dashboard ----------
export async function dashboardData() {
  await requireAdmin();
  const paidAt = sql`${payments.completedAt}`;
  const net = sql`case when ${payments.kind} = 'charge' then ${payments.amountCents} else -${payments.amountCents} end`;
  const [[k], monthly, recent, popular, upcoming, [tpl]] = await Promise.all([
    db
      .select({
        revenue: sql<number>`coalesce(sum(${net}) filter (where ${paidAt} >= ${monthStart}), 0)::int`,
        revenuePrev: sql<number>`coalesce(sum(${net}) filter (where ${paidAt} >= ${monthStart} - interval '1 month' and ${paidAt} < ${monthStart}), 0)::int`,
        ordersPaid: sql<number>`count(*) filter (where ${payments.kind} = 'charge' and ${paidAt} >= ${monthStart})::int`,
        ordersPaidPrev: sql<number>`count(*) filter (where ${payments.kind} = 'charge' and ${paidAt} >= ${monthStart} - interval '1 month' and ${paidAt} < ${monthStart})::int`,
        liveCards: sql<number>`(select count(*)::int from ${cards} where ${cards.isPublished})`,
        cardsTotal: sql<number>`(select count(*)::int from ${cards})`,
        customers: sql<number>`(select count(*)::int from ${users} where ${users.role} = 'customer')`,
        customersNew: sql<number>`(select count(*)::int from ${users} where ${users.role} = 'customer' and ${users.createdAt} >= ${monthStart})`,
        customersPrev: sql<number>`(select count(*)::int from ${users} where ${users.role} = 'customer' and ${users.createdAt} >= ${monthStart} - interval '1 month' and ${users.createdAt} < ${monthStart})`,
      })
      .from(payments)
      .where(eq(payments.status, "success")),
    // Hasil bersih 12 bulan terakhir (termasuk bulan kosong)
    db.execute<{ month: string; value: number }>(sql`
      select to_char(m, 'YYYY-MM') as month,
        coalesce((select sum(case when p.kind = 'charge' then p.amount_cents else -p.amount_cents end)
          from payments p where p.status = 'success'
          and (p.completed_at at time zone ${TZ}) >= m and (p.completed_at at time zone ${TZ}) < m + interval '1 month'), 0)::int as value
      from generate_series(date_trunc('month', now() at time zone ${TZ}) - interval '11 months', date_trunc('month', now() at time zone ${TZ}), interval '1 month') m
      order by m`),
    db
      .select({
        id: orders.id,
        orderNo: orders.orderNo,
        status: orders.status,
        createdAt: orders.createdAt,
        amountCents: orders.amountCents,
        packageName: orders.packageName,
        customerName: users.name,
        templateName: templates.name,
      })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .leftJoin(templates, eq(templates.id, orders.templateId))
      .orderBy(desc(orders.createdAt))
      .limit(5),
    db
      .select({
        id: templates.id,
        name: templates.name,
        category: templateCategories.name,
        design: templates.design,
        thumb: templates.thumbnailUrl,
        sold: sql<number>`count(${orders.id})::int`,
      })
      .from(templates)
      .innerJoin(orders, and(eq(orders.templateId, templates.id), eq(orders.status, "paid")))
      .leftJoin(templateCategories, eq(templateCategories.id, templates.categoryId))
      .groupBy(templates.id, templateCategories.name)
      .orderBy(desc(sql`count(${orders.id})`))
      .limit(5),
    db
      .select({
        id: cards.id,
        slug: cards.slug,
        details: cards.details,
        templateName: templates.name,
        eventAt: sql<Date>`coalesce(${cards.eventDate}, nullif(${cards.details}->>'startsAt', '')::timestamptz)`.mapWith(cards.eventDate),
        pax: sql<number>`(select coalesce(sum(${rsvps.pax}), 0)::int from ${rsvps} where ${rsvps.cardId} = ${q(cards.id)} and ${rsvps.attending})`,
      })
      .from(cards)
      .innerJoin(templates, eq(templates.id, cards.templateId))
      .where(and(eq(cards.isPublished, true), sql`coalesce(${cards.eventDate}, nullif(${cards.details}->>'startsAt', '')::timestamptz) >= now()`))
      .orderBy(sql`coalesce(${cards.eventDate}, nullif(${cards.details}->>'startsAt', '')::timestamptz)`)
      .limit(6),
    db
      .select({
        total: sql<number>`count(*)::int`,
        drafts: sql<number>`count(*) filter (where ${templates.status} <> 'published')::int`,
        categories: sql<number>`(select count(*)::int from ${templateCategories})`,
      })
      .from(templates),
  ]);
  return {
    kpi: k,
    monthly: [...monthly].map((m) => ({ month: m.month, value: Number(m.value) })),
    recent,
    popular: popular.map(({ design, ...t }) => ({ ...t, preview: designPreview(design) })),
    upcoming: upcoming.map(({ details, ...c }) => {
      const d = cardDetailsSchema.parse(details ?? {});
      return { ...c, title: d.title || c.templateName, venue: d.venue?.name || d.venue?.address || "" };
    }),
    templates: tpl,
  };
}
export type DashboardData = Awaited<ReturnType<typeof dashboardData>>;
