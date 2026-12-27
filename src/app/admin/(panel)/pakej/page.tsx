import type { Metadata } from "next";
import { Pencil, Plus } from "lucide-react";
import { Button, Card, CardHeader, PageHeader } from "@/components/admin/card";
import { PlansManager } from "@/components/admin/plans-manager";
import { Toggle } from "@/components/admin/toggle";
import { addons, plans, promoCodes, rm } from "@/lib/admin-mock";

export const metadata: Metadata = { title: "Pakej & Harga · Ecard Kotakia" };

export default function PlansPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        eyebrow="Jualan"
        title="Pakej & Harga"
        description="Tetapkan pakej yang pelanggan boleh beli, ciri tambahan dan kod promosi."
      />

      <PlansManager plans={plans} />

      <div className="grid gap-6 xl:grid-cols-5">
        {/* Tambahan */}
        <Card className="xl:col-span-3" flush>
          <div className="px-6 pt-6">
            <CardHeader
              title="Ciri Tambahan (Add-on)"
              subtitle="Pelanggan boleh tambah ke mana-mana pakej semasa checkout"
              action={
                <Button variant="outline" className="py-2 text-xs">
                  <Plus className="size-3.5" />
                  Tambah
                </Button>
              }
            />
          </div>
          <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead>
              <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-6 py-3 font-medium">Tambahan</th>
                <th className="px-3 py-3 text-right font-medium">Harga</th>
                <th className="px-3 py-3 text-right font-medium">Terjual</th>
                <th className="px-3 py-3 font-medium">Aktif</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {addons.map((a) => (
                <tr key={a.name} className="hover:bg-cream/50">
                  <td className="px-6 py-3.5">
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-muted">{a.desc}</p>
                  </td>
                  <td className="px-3 py-3.5 text-right font-semibold tabular-nums">{rm(a.price)}</td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-muted">{a.sold}</td>
                  <td className="px-3 py-3.5">
                    <Toggle defaultOn={a.active} label={`Aktifkan ${a.name}`} />
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button type="button" aria-label={`Edit ${a.name}`} className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-ink">
                      <Pencil className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Card>

        {/* Kod promo */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Kod Promosi"
            subtitle="Diskaun yang dimasukkan semasa checkout"
            action={
              <Button variant="outline" className="py-2 text-xs">
                <Plus className="size-3.5" />
                Kod Baru
              </Button>
            }
          />
          <ul className="space-y-3">
            {promoCodes.map((p) => {
              const pct = Math.min(100, Math.round((p.used / p.limit) * 100));
              return (
                <li key={p.code} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-lg border border-dashed border-gold-400 bg-gold-50 px-2.5 py-1 font-mono text-sm font-semibold text-gold-800">
                      {p.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        p.active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {p.active ? "Aktif" : "Tamat"}
                    </span>
                  </div>
                  <p className="mt-3 text-sm">
                    Diskaun <span className="font-semibold">{p.value}</span>
                    <span className="text-muted"> · {p.type} · tamat {p.expires}</span>
                  </p>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs text-muted">
                      <span>Digunakan</span>
                      <span className="tabular-nums">
                        {p.used} / {p.limit}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream">
                      <div className="h-full rounded-full bg-gold-600" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
