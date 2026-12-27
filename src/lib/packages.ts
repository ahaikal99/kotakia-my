import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { packages } from "@/db/schema";

// Pakej yang dijual (awam: landing page & tempahan pelanggan)
export async function listActivePackages() {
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
      features: packages.features,
    })
    .from(packages)
    .where(eq(packages.isActive, true))
    .orderBy(asc(packages.sortOrder), asc(packages.priceCents));
}
export type PublicPackage = Awaited<ReturnType<typeof listActivePackages>>[number];

export const fmtRM = (cents: number) =>
  `RM ${(cents / 100).toLocaleString("en-MY", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const fmtRM2 = (cents: number) => `RM ${(cents / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function durationLabel(days: number) {
  if (days % 365 === 0) return `${days / 365 === 1 ? 12 : (days / 365) * 12} bulan`;
  if (days % 30 === 0) return `${days / 30} bulan`;
  return `${days} hari`;
}

// SST dalam mata asas (6% = 600) dan jumlah dibundarkan ke sen
export function priceWithTax(priceCents: number, ratePercent: number) {
  const rate = Math.round(ratePercent * 100);
  const tax = Math.round((priceCents * rate) / 10000);
  return { subtotal: priceCents, rate, tax, total: priceCents + tax };
}

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$/;
export const RESERVED_SLUGS = new Set(["admin", "akaun", "api", "demo", "pratonton", "log-masuk", "daftar", "kotakia"]);
