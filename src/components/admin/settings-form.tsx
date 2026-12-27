"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { Button } from "./card";
import { ErrorNote, inputCls } from "./modal";
import { Switch } from "./switch";
import { saveSettings } from "@/lib/settings-actions";
import type { Settings, SettingsKey } from "@/lib/settings-schema";

type FieldDef = {
  name: string;
  label: string;
  type: "text" | "email" | "tel" | "url" | "textarea" | "number" | "switch";
  hint?: string;
  placeholder?: string;
  suffix?: string;
  wide?: boolean;
  step?: number;
};

// Susun atur borang bagi setiap kumpulan tetapan
const FIELDS: { [K in SettingsKey]: { section?: string; fields: FieldDef[] }[] } = {
  perniagaan: [
    {
      fields: [
        { name: "namaJenama", label: "Nama jenama", type: "text", placeholder: "Kotakia" },
        { name: "namaSyarikat", label: "Nama syarikat berdaftar", type: "text", placeholder: "Kotakia Enterprise" },
        { name: "noSsm", label: "No. pendaftaran SSM", type: "text", placeholder: "202601012345 (SA0123456-X)" },
        { name: "emelSokongan", label: "Emel sokongan pelanggan", type: "email", placeholder: "hello@kotakia.my" },
        { name: "telefon", label: "No. telefon", type: "tel", placeholder: "03-1234 5678" },
        { name: "whatsapp", label: "No. WhatsApp", type: "tel", placeholder: "012-345 6789", hint: "Untuk butang WhatsApp di laman pelanggan" },
        { name: "alamat", label: "Alamat perniagaan", type: "textarea", wide: true, hint: "Dipaparkan pada invois" },
      ],
    },
    {
      section: "Pautan & media sosial",
      fields: [
        { name: "lamanWeb", label: "Laman web", type: "url", placeholder: "https://kotakia.my" },
        { name: "instagram", label: "Instagram", type: "url", placeholder: "https://instagram.com/kotakia" },
        { name: "facebook", label: "Facebook", type: "url", placeholder: "https://facebook.com/kotakia" },
        { name: "tiktok", label: "TikTok", type: "url", placeholder: "https://tiktok.com/@kotakia" },
      ],
    },
  ],
  kad: [
    {
      fields: [
        { name: "tempohAktifHari", label: "Tempoh kad aktif selepas majlis", type: "number", suffix: "hari", hint: "Selepas tempoh ini, pautan kad ditutup secara automatik" },
        { name: "hadTetamuLalai", label: "Had RSVP lalai", type: "number", suffix: "tetamu", hint: "Boleh diubah mengikut pakej" },
        { name: "rsvpLalai", label: "Aktifkan RSVP pada kad baharu", type: "switch", wide: true },
        { name: "ucapanPerluKelulusan", label: "Ucapan tetamu perlu diluluskan dahulu", type: "switch", wide: true, hint: "Ucapan hanya dipaparkan di kad selepas pelanggan meluluskannya" },
        { name: "paparJenama", label: 'Papar "Dikuasakan oleh Kotakia" di kad', type: "switch", wide: true, hint: "Boleh dibuang untuk pakej premium" },
      ],
    },
  ],
  pesanan: [
    {
      fields: [
        { name: "prefixNoPesanan", label: "Prefix nombor pesanan", type: "text", placeholder: "KTK-", hint: "Contoh: KTK-10483" },
        { name: "kadarSst", label: "Kadar SST", type: "number", suffix: "%", step: 0.5, hint: "Letak 0 jika belum berdaftar SST" },
        { name: "emelNotifikasi", label: "Emel notifikasi pentadbir", type: "email", placeholder: "admin@kotakia.my", wide: true },
        { name: "notifikasiPesananBaru", label: "Hantar emel bila ada pesanan baharu", type: "switch", wide: true },
      ],
    },
  ],
  pembayaran: [
    {
      section: "Kaedah dalam talian",
      fields: [
        { name: "fpx", label: "Perbankan dalam talian (FPX)", type: "switch", wide: true },
        { name: "kad", label: "Kad debit / kredit", type: "switch", wide: true },
        { name: "ewallet", label: "e-Dompet", type: "switch", wide: true },
      ],
    },
    {
      section: "Pindahan bank manual",
      fields: [
        { name: "pindahanBank", label: "Terima pindahan bank", type: "switch", wide: true, hint: "Pelanggan memindahkan wang sendiri. Kad diaktifkan selepas anda mengesahkan bayaran di menu Pembayaran." },
        { name: "namaBank", label: "Nama bank", type: "text", placeholder: "Contoh: Maybank" },
        { name: "noAkaun", label: "No. akaun", type: "text", placeholder: "Nombor akaun syarikat" },
        { name: "namaPemegang", label: "Nama pemegang akaun", type: "text", wide: true, placeholder: "Seperti tertera dalam akaun bank" },
        { name: "arahan", label: "Arahan tambahan", type: "textarea", wide: true, hint: "Contoh: hantar bukti pindahan melalui WhatsApp" },
      ],
    },
  ],
};

export function SettingsForm<K extends SettingsKey>({
  settingsKey,
  initial,
  title,
  description,
}: {
  settingsKey: K;
  initial: Settings[K];
  title: string;
  description?: string;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(initial as Record<string, unknown>);
  const [saved, setSaved] = useState<Record<string, unknown>>(initial as Record<string, unknown>);
  const [error, setError] = useState<{ message: string; fields?: Record<string, string> } | null>(null);
  const [ok, setOk] = useState(false);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  const set = (name: string, v: unknown) => {
    setValues((s) => ({ ...s, [name]: v }));
    setOk(false);
  };

  const submit = () =>
    start(async () => {
      setError(null);
      const r = await saveSettings(settingsKey, values as Settings[K]);
      if (r.ok) {
        setSaved(values);
        setOk(true);
      } else setError({ message: r.error, fields: r.fields });
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="rounded-2xl border border-line bg-white"
    >
      <div className="border-b border-line px-6 py-5">
        <h2 className="font-serif text-2xl font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      <div className="space-y-6 px-6 py-5">
        {FIELDS[settingsKey].map((group, gi) => (
          <div key={gi}>
            {group.section && <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted">{group.section}</p>}
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {group.fields.map((f) => (
                <FieldInput
                  key={f.name}
                  def={f}
                  value={values[f.name]}
                  onChange={(v) => set(f.name, v)}
                  invalid={error?.fields?.[f.name]}
                />
              ))}
            </div>
          </div>
        ))}
        {error && <ErrorNote>{error.message}</ErrorNote>}
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
        {ok && !dirty && (
          <span className="flex items-center gap-1.5 text-sm text-emerald-700">
            <CheckCircle2 className="size-4" /> Disimpan
          </span>
        )}
        {dirty && (
          <Button variant="ghost" onClick={() => { setValues(saved); setError(null); }}>
            Batal perubahan
          </Button>
        )}
        <Button type="submit" disabled={!dirty || pending}>
          <Save className="size-4 text-gold-400" /> {pending ? "Menyimpan..." : "Simpan"}
        </Button>
      </div>
    </form>
  );
}

function FieldInput({ def: f, value, onChange, invalid }: { def: FieldDef; value: unknown; onChange: (v: unknown) => void; invalid?: string }) {
  const cls = `${inputCls} ${invalid ? "border-red-300 ring-4 ring-red-50" : ""}`;
  if (f.type === "switch") {
    return (
      <div className="flex items-start justify-between gap-4 rounded-xl border border-line p-4 sm:col-span-2">
        <div>
          <p className="text-sm font-medium">{f.label}</p>
          {f.hint && <p className="mt-0.5 text-xs text-muted">{f.hint}</p>}
        </div>
        <Switch checked={Boolean(value)} label={f.label} onChange={onChange} />
      </div>
    );
  }
  return (
    <label className={`block ${f.wide ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-sm font-medium">{f.label}</span>
      {f.type === "textarea" ? (
        <textarea value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} rows={3} className={`${cls} resize-none`} />
      ) : f.type === "number" ? (
        <div className="relative">
          <input
            type="number"
            inputMode="decimal"
            step={f.step ?? 1}
            value={Number.isFinite(value) ? String(value) : ""}
            onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
            className={`${cls} ${f.suffix ? "pr-20" : ""} tabular-nums`}
          />
          {f.suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-muted">{f.suffix}</span>}
        </div>
      ) : (
        <input
          type={f.type}
          value={String(value ?? "")}
          onChange={(e) => onChange(f.name === "prefixNoPesanan" ? e.target.value.toUpperCase() : e.target.value)}
          placeholder={f.placeholder}
          className={cls}
        />
      )}
      {invalid ? (
        <span className="mt-1 block text-xs text-red-600">{invalid}</span>
      ) : (
        f.hint && <span className="mt-1 block text-xs text-muted">{f.hint}</span>
      )}
    </label>
  );
}
