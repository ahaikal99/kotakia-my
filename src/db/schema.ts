import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  jsonb,
  timestamp,
  index,
  pgSequence,
} from "drizzle-orm/pg-core";
import type { CardDetails } from "@/lib/card-schema";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

// ---------- Pengguna ----------
export const userRole = pgEnum("user_role", ["admin", "customer"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // Nama pengguna untuk log masuk admin (pelanggan boleh guna emel)
  username: text("username").unique(),
  // Format: scrypt$<N>$<salt base64>$<hash base64>. Kosong = tiada log masuk kata laluan
  passwordHash: text("password_hash"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  // Akaun dinyahaktifkan tidak boleh log masuk (sesi sedia ada turut ditolak)
  isActive: boolean("is_active").default(true).notNull(),
  phone: text("phone"),
  role: userRole("role").default("customer").notNull(),
  ...timestamps,
});

// ---------- Sesi log masuk ----------
// Cookie hanya menyimpan token rawak; di sini disimpan hash SHA-256 token itu,
// jadi kebocoran database tidak membolehkan sesi dicuri.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256(token) hex
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  userAgent: text("user_agent"),
  // Aktiviti terakhir: sesi tamat jika tiada aktiviti melebihi had (lihat IDLE_MINUTES dalam src/lib/session.ts)
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------- Template (dicipta oleh admin dalam editor) ----------
export const templateCategories = pgTable("template_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(), // cth: Perkahwinan, Aqiqah, Hari Jadi
  slug: text("slug").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  ...timestamps,
});

export const templateStatus = pgEnum("template_status", ["draft", "published", "archived"]);

export const templates = pgTable(
  "templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryId: uuid("category_id").references(() => templateCategories.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    status: templateStatus("status").default("draft").notNull(),
    // JSON design dari canvas editor (pages, elements, placeholder {{field}})
    design: jsonb("design").$type<Record<string, unknown>>().notNull().default({}),
    // Senarai medan yang pelanggan perlu isi, cth: nama_pengantin, tarikh_majlis
    fields: jsonb("fields").$type<string[]>().notNull().default([]),
    thumbnailUrl: text("thumbnail_url"),
    isPremium: boolean("is_premium").default(false).notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [index("templates_category_idx").on(t.categoryId)],
);

// ---------- Pakej & pesanan ----------
export const packages = pgTable("packages", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique(), // cth: asas, premium, bisnes
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  priceCents: integer("price_cents").notNull(), // RM 49.00 = 4900
  comparePriceCents: integer("compare_price_cents"), // harga asal (dicoret)
  activeDays: integer("active_days").notNull().default(90), // tempoh kad aktif
  maxGuests: integer("max_guests"), // null = tanpa had
  premiumTemplates: boolean("premium_templates").default(false).notNull(),
  featured: boolean("featured").default(false).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  features: jsonb("features").$type<string[]>().notNull().default([]),
  isActive: boolean("is_active").default(true).notNull(),
  ...timestamps,
});

export const orderStatus = pgEnum("order_status", ["pending", "paid", "failed", "refunded", "cancelled"]);
// Nombor pesanan berturutan (dipaparkan dengan prefix dari Tetapan, cth: KTK-10001)
export const orderNoSeq = pgSequence("order_no_seq", { startWith: 10001 });

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  orderNo: text("order_no").unique(),
  packageId: uuid("package_id").references(() => packages.id),
  templateId: uuid("template_id").references(() => templates.id, { onDelete: "set null" }),
  // Pautan & tajuk kad yang akan dicipta selepas bayaran berjaya
  cardSlug: text("card_slug"),
  cardTitle: text("card_title"),
  // Salinan nama & harga pakej semasa pesanan (resit kekal betul walaupun pakej diubah)
  packageName: text("package_name"),
  subtotalCents: integer("subtotal_cents").notNull().default(0),
  taxRate: integer("tax_rate_bp").notNull().default(0), // mata asas: 600 = 6%
  taxCents: integer("tax_cents").notNull().default(0),
  amountCents: integer("amount_cents").notNull(), // jumlah dibayar
  status: orderStatus("status").default("pending").notNull(),
  paymentProvider: text("payment_provider"), // dummy / toyyibpay / billplz
  paymentMethod: text("payment_method"), // fpx / kad / ewallet
  paymentRef: text("payment_ref"),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  adminNote: text("admin_note"), // nota dalaman pentadbir (tidak dilihat pelanggan)
  ...timestamps,
});

// ---------- Transaksi bayaran (satu baris setiap percubaan bayar / pulangan) ----------
export const paymentKind = pgEnum("payment_kind", ["charge", "refund"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "success", "failed", "cancelled"]);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .references(() => orders.id, { onDelete: "cascade" })
      .notNull(),
    kind: paymentKind("kind").default("charge").notNull(),
    status: paymentStatus("status").default("pending").notNull(),
    provider: text("provider").notNull(), // dummy / manual / toyyibpay / billplz
    method: text("method"), // fpx / kad / ewallet / bank
    amountCents: integer("amount_cents").notNull(),
    ref: text("ref"),
    note: text("note"),
    // Pentadbir yang mengesahkan / memulangkan (null jika automatik dari gerbang)
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("payments_order_idx").on(t.orderId), index("payments_created_idx").on(t.createdAt)],
);

// ---------- Kad milik pelanggan ----------
export const cards = pgTable("cards", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  templateId: uuid("template_id")
    .references(() => templates.id)
    .notNull(),
  orderId: uuid("order_id").references(() => orders.id),
  slug: text("slug").notNull().unique(), // kotakia.my/k/{slug}
  // Nilai yang pelanggan isi untuk setiap placeholder
  data: jsonb("data").$type<Record<string, string>>().notNull().default({}),
  // Maklumat majlis untuk app kad: tarikh, lokasi, kenalan, tetapan RSVP (lihat src/lib/card-schema.ts)
  details: jsonb("details").$type<CardDetails>().notNull().default({} as CardDetails),
  isPublished: boolean("is_published").default(false).notNull(),
  eventDate: timestamp("event_date", { withTimezone: true }),
  ...timestamps,
});

// ---------- RSVP tetamu ----------
export const rsvps = pgTable(
  "rsvps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .references(() => cards.id, { onDelete: "cascade" })
      .notNull(),
    guestName: text("guest_name").notNull(),
    phone: text("phone"),
    attending: boolean("attending").notNull(),
    pax: integer("pax").default(1).notNull(),
    message: text("message"),
    ...timestamps,
  },
  (t) => [index("rsvps_card_idx").on(t.cardId)],
);

// ---------- Aset & gambar (untuk editor design) ----------
export const assetKind = pgEnum("asset_kind", ["hiasan", "latar", "bingkai", "ikon", "foto"]);

export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    kind: assetKind("kind").default("hiasan").notNull(),
    storageKey: text("storage_key").notNull().unique(), // laluan fail dalam storan
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    ...timestamps,
  },
  (t) => [index("assets_kind_idx").on(t.kind)],
);

// ---------- Font (untuk editor design) ----------
export const fontSource = pgEnum("font_source", ["google", "upload"]);

export const fonts = pgTable("fonts", {
  id: uuid("id").primaryKey().defaultRandom(),
  family: text("family").notNull().unique(), // nama font sebenar, disimpan dalam JSON design
  label: text("label").notNull(),
  group: text("group").notNull(), // Serif / Tulisan tangan / Sans / Arab / Lain-lain
  source: fontSource("source").notNull(),
  // Google: spesifikasi paksi, cth "ital,wght@0,400;0,700;1,400". Upload: kosong
  googleSpec: text("google_spec"),
  storageKey: text("storage_key"), // fail font (upload sahaja)
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  ...timestamps,
});

// ---------- Tetapan sistem (kunci → nilai JSON) ----------
// Bentuk & nilai lalai setiap kunci ditakrif dalam src/lib/settings-schema.ts
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// ---------- Ucapan tetamu (dari app kad) ----------
export const wishStatus = pgEnum("wish_status", ["pending", "shown", "hidden", "reported"]);

export const wishes = pgTable(
  "wishes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .references(() => cards.id, { onDelete: "cascade" })
      .notNull(),
    guestName: text("guest_name").notNull(),
    message: text("message").notNull(),
    status: wishStatus("status").default("pending").notNull(),
    ...timestamps,
  },
  (t) => [index("wishes_card_idx").on(t.cardId, t.status)],
);

// ---------- Lagu latar untuk app kad ----------
export const songs = pgTable("songs", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  artist: text("artist"),
  storageKey: text("storage_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  durationSec: integer("duration_sec"),
  isActive: boolean("is_active").default(true).notNull(),
  ...timestamps,
});
