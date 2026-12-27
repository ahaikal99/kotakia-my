CREATE TYPE "public"."payment_kind" AS ENUM('charge', 'refund');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'success', 'failed', 'cancelled');--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"kind" "payment_kind" DEFAULT 'charge' NOT NULL,
	"status" "payment_status" DEFAULT 'pending' NOT NULL,
	"provider" text NOT NULL,
	"method" text,
	"amount_cents" integer NOT NULL,
	"ref" text,
	"note" text,
	"actor_id" uuid,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "payments_created_idx" ON "payments" USING btree ("created_at");--> statement-breakpoint
-- Isi transaksi bagi pesanan sedia ada (sebelum jadual payments wujud)
INSERT INTO "payments" ("order_id", "kind", "status", "provider", "method", "amount_cents", "ref", "completed_at", "created_at")
SELECT "id", 'charge',
  CASE WHEN "status" IN ('paid', 'refunded') THEN 'success'::payment_status ELSE 'failed'::payment_status END,
  coalesce("payment_provider", 'dummy'), "payment_method", "amount_cents", "payment_ref",
  coalesce("paid_at", "updated_at"), coalesce("paid_at", "updated_at")
FROM "orders"
WHERE "status" IN ('paid', 'refunded') OR ("status" = 'failed' AND "payment_ref" IS NOT NULL);
