ALTER TYPE "public"."order_status" ADD VALUE 'cancelled';--> statement-breakpoint
CREATE SEQUENCE "public"."order_no_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 10001 CACHE 1;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "order_no" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "template_id" uuid;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "card_slug" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "card_title" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "package_name" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "subtotal_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "tax_rate_bp" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "tax_cents" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_method" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "cancelled_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "tagline" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "compare_price_cents" integer;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "active_days" integer DEFAULT 90 NOT NULL;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "max_guests" integer;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "premium_templates" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "packages" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_template_id_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."templates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_order_no_unique" UNIQUE("order_no");--> statement-breakpoint
ALTER TABLE "packages" ADD CONSTRAINT "packages_slug_unique" UNIQUE("slug");--> statement-breakpoint
-- Pakej awal (sama dengan paparan harga sebelum ini). Tidak menimpa pakej sedia ada.
INSERT INTO "packages" ("slug", "name", "tagline", "price_cents", "compare_price_cents", "active_days", "max_guests", "premium_templates", "featured", "sort_order", "features") VALUES
('asas', 'Asas', 'Untuk majlis kecil dan sederhana', 3900, 4900, 90, 200, false, false, 1, '["1 template pilihan","RSVP sehingga 200 tetamu","Peta Waze & Google Maps","Kiraan detik majlis","Aktif 3 bulan"]'),
('premium', 'Premium', 'Pilihan paling popular untuk perkahwinan', 8900, 11900, 180, 1000, true, true, 2, '["Semua template termasuk premium","RSVP sehingga 1,000 tetamu","Lagu latar & animasi kad","Ucapan tetamu (guestbook)","Aktif 6 bulan"]'),
('bisnes', 'Bisnes', 'Majlis korporat, reunion dan acara besar', 14900, NULL, 365, NULL, true, false, 3, '["Semua ciri Premium","RSVP tanpa had","Eksport senarai tetamu (CSV)","Sokongan keutamaan","Aktif 12 bulan"]')
ON CONFLICT ("slug") DO NOTHING;
