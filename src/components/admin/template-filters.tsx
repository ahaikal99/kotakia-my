"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SearchBox, selectCls } from "./card";

type Counts = { total: number; published: number; draft: number; archived: number };

const tabs = [
  { key: "", label: "Semua", count: (c: Counts) => c.total },
  { key: "published", label: "Diterbitkan", count: (c: Counts) => c.published },
  { key: "draft", label: "Draf", count: (c: Counts) => c.draft },
  { key: "archived", label: "Diarkib", count: (c: Counts) => c.archived },
];

// Tapisan disimpan dalam URL (?status=&kategori=&q=) supaya boleh dikongsi dan di-refresh
export function TemplateFilters({
  categories,
  counts,
  current,
}: {
  categories: { id: string; name: string; slug: string }[];
  counts: Counts;
  current: { status: string; category: string; q: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(current.q);

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  // Cari selepas pengguna berhenti menaip
  useEffect(() => {
    if (q.trim() === current.q) return;
    const t = window.setTimeout(() => update("q", q.trim()), 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className={`flex flex-wrap items-center gap-3 transition ${pending ? "opacity-60" : ""}`}>
      <div className="flex max-w-full overflow-x-auto rounded-xl border border-line bg-white p-1 text-sm">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => update("status", t.key)}
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
              current.status === t.key ? "bg-ink font-medium text-white" : "text-muted hover:text-ink"
            }`}
          >
            {t.label} <span className="opacity-60">{t.count(counts)}</span>
          </button>
        ))}
      </div>
      <SearchBox value={q} onChange={setQ} placeholder="Cari nama template" />
      <select value={current.category} onChange={(e) => update("kategori", e.target.value)} className={selectCls}>
        <option value="">Semua kategori</option>
        {categories.map((c) => (
          <option key={c.id} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );
}
