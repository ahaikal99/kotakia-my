CREATE TYPE "public"."asset_kind" AS ENUM('hiasan', 'latar', 'bingkai', 'ikon', 'foto');--> statement-breakpoint
CREATE TYPE "public"."font_source" AS ENUM('google', 'upload');--> statement-breakpoint
CREATE TABLE "assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"kind" "asset_kind" DEFAULT 'hiasan' NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"width" integer,
	"height" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assets_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
CREATE TABLE "fonts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"family" text NOT NULL,
	"label" text NOT NULL,
	"group" text NOT NULL,
	"source" "font_source" NOT NULL,
	"google_spec" text,
	"storage_key" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fonts_family_unique" UNIQUE("family")
);
--> statement-breakpoint
ALTER TABLE "template_categories" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "template_categories" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "assets_kind_idx" ON "assets" USING btree ("kind");