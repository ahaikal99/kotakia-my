"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Archive, Braces, Copy, Crown, Ellipsis, FileEdit, Globe, Pencil, Smartphone, Trash2 } from "lucide-react";
import { Pill, type PillTone } from "./card";
import {
  deleteTemplate,
  duplicateTemplate,
  setTemplateCategory,
  setTemplatePremium,
  setTemplateStatus,
  type ActionResult,
} from "@/lib/template-actions";
import { confirmDialog } from "@/components/ui/dialogs";

type Status = "draft" | "published" | "archived";

export type TemplateCardData = {
  id: string;
  name: string;
  status: Status;
  isPremium: boolean;
  thumbnailUrl: string | null;
  fields: string[];
  width: number | null;
  height: number | null;
  updatedAt: string;
  categoryId: string | null;
  categoryName: string | null;
  cardCount: number;
};

const statusMeta: Record<Status, { label: string; tone: PillTone }> = {
  published: { label: "Diterbitkan", tone: "green" },
  draft: { label: "Draf", tone: "blue" },
  archived: { label: "Diarkib", tone: "stone" },
};

const BULAN = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
// Format tetap (bukan toLocaleString) supaya sama di server dan browser
function formatDate(iso: string) {
  const d = new Date(iso);
  const my = new Date(d.getTime() + 8 * 3600_000); // waktu Malaysia
  const h = my.getUTCHours();
  const m = String(my.getUTCMinutes()).padStart(2, "0");
  return `${my.getUTCDate()} ${BULAN[my.getUTCMonth()]} ${my.getUTCFullYear()}, ${h % 12 || 12}:${m} ${h < 12 ? "PG" : "PTG"}`;
}

export function TemplateCard({
  template: t,
  categories,
}: {
  template: TemplateCardData;
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const run = (fn: () => Promise<ActionResult<unknown>>) => {
    setMenu(false);
    setError(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error);
    });
  };

  const s = statusMeta[t.status];
  const ratio = t.width && t.height ? `${t.width} / ${t.height}` : "9 / 16";

  return (
    <article className={`group relative flex flex-col rounded-2xl border border-line bg-white transition ${menu ? "z-30" : ""} ${pending ? "opacity-60" : ""}`}>
      <Link href={`/admin/editor?id=${t.id}`} className="relative block overflow-hidden rounded-t-2xl bg-[#efebe4] p-5" title="Buka dalam editor">
        <div className="flex h-72 items-center justify-center">
          {t.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.thumbnailUrl} alt={t.name} className="max-h-full max-w-full rounded shadow-md ring-1 ring-black/5" />
          ) : (
            <div className="flex h-full items-center justify-center rounded bg-white text-xs text-muted shadow-md" style={{ aspectRatio: ratio }}>
              Tiada pratonton
            </div>
          )}
        </div>
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Pill tone={s.tone}>{s.label}</Pill>
          {t.isPremium && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2 py-1 text-[11px] font-semibold text-gold-300">
              <Crown className="size-3" /> Premium
            </span>
          )}
        </div>
        <span className="absolute inset-0 flex items-center justify-center bg-ink/0 opacity-0 transition group-hover:bg-ink/30 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold shadow-lg">
            <Pencil className="size-4" /> Edit design
          </span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{t.name}</h3>
            <p className="text-xs text-muted">{t.categoryName ?? "Tiada kategori"}</p>
          </div>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Tindakan"
              onClick={() => setMenu((m) => !m)}
              className="rounded-lg p-1.5 text-muted hover:bg-cream hover:text-ink"
            >
              <Ellipsis className="size-4" />
            </button>
            {menu && (
              <div className="absolute right-0 top-full z-20 mt-1 w-56 overflow-hidden rounded-xl border border-line bg-white py-1 text-sm shadow-xl">
                <Link
                  href={`/admin/pratonton/${t.id}`}
                  target="_blank"
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-left hover:bg-cream"
                >
                  <Smartphone className="size-4 text-gold-700" /> Pratonton app kad
                </Link>
                <div className="my-1 border-t border-line" />
                {t.status !== "published" && (
                  <MenuItem icon={<Globe className="size-4 text-emerald-600" />} onClick={() => run(() => setTemplateStatus(t.id, "published"))}>
                    Terbitkan
                  </MenuItem>
                )}
                {t.status !== "draft" && (
                  <MenuItem icon={<FileEdit className="size-4" />} onClick={() => run(() => setTemplateStatus(t.id, "draft"))}>
                    Jadikan draf
                  </MenuItem>
                )}
                {t.status !== "archived" && (
                  <MenuItem icon={<Archive className="size-4" />} onClick={() => run(() => setTemplateStatus(t.id, "archived"))}>
                    Arkibkan
                  </MenuItem>
                )}
                <div className="my-1 border-t border-line" />
                <MenuItem icon={<Crown className="size-4 text-gold-600" />} onClick={() => run(() => setTemplatePremium(t.id, !t.isPremium))}>
                  {t.isPremium ? "Buang tanda premium" : "Tanda sebagai premium"}
                </MenuItem>
                <MenuItem
                  icon={<Copy className="size-4" />}
                  onClick={() =>
                    run(async () => {
                      const r = await duplicateTemplate(t.id);
                      if (r.ok) router.refresh();
                      return r;
                    })
                  }
                >
                  Gandakan
                </MenuItem>
                <div className="px-4 py-2">
                  <label className="mb-1 block text-[11px] text-muted">Kategori</label>
                  <select
                    value={t.categoryId ?? ""}
                    onChange={(e) => run(() => setTemplateCategory(t.id, e.target.value || null))}
                    className="w-full rounded-lg border border-line px-2 py-1.5 text-sm outline-none focus:border-gold-400"
                  >
                    <option value="">Tiada kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="my-1 border-t border-line" />
                <MenuItem
                  danger
                  icon={<Trash2 className="size-4" />}
                  onClick={async () => {
                    setMenu(false);
                    if (await confirmDialog({ title: `Padam template "${t.name}"?`, message: "Tindakan ini tidak boleh dibatalkan.", confirmLabel: "Padam", danger: true }))
                      run(() => deleteTemplate(t.id));
                  }}
                >
                  Padam
                </MenuItem>
              </div>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Braces className="size-3" /> {t.fields.length} medan
          </span>
          {t.width && t.height && (
            <span>
              {t.width} × {t.height}
            </span>
          )}
          <span>{t.cardCount} kad</span>
        </div>
        <p className="mt-auto pt-3 text-[11px] text-muted">Dikemas kini {formatDate(t.updatedAt)}</p>

        {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      </div>
    </article>
  );
}

function MenuItem({
  children,
  icon,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 px-4 py-2 text-left hover:bg-cream ${danger ? "text-red-600" : ""}`}
    >
      {icon}
      {children}
    </button>
  );
}
