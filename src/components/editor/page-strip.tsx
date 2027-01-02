"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Copy, MailOpen, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { MAX_PAGES } from "@/lib/card-design";
import { PAGE_PRESETS, type PagePreset } from "./page-presets";

export type PageMeta = { id: string; name: string; kind: "cover" | "main" | "page" };

type Props = {
  pages: PageMeta[];
  current: string;
  thumbs: Record<string, string>;
  aspect: number;
  busy: boolean;
  onSelect: (id: string) => void;
  onAdd: (preset: PagePreset) => void;
  onAddCover: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  /** Seret: alih halaman tambahan ke kedudukan `to` (indeks antara halaman tambahan) */
  onReorder: (id: string, to: number) => void;
};

// Seretan bermula selepas 5px supaya klik biasa masih memilih halaman
type Drag = { id: string; from: number; pointerId: number; startX: number; rects: DOMRect[]; active: boolean };
const GAP = 12; // gap-3

// Menu terapung di luar jalur halaman (jalur menggunakan overflow-x, yang memotong menu biasa).
// Dipaparkan melalui portal dengan kedudukan fixed, di atas butang yang membukanya.
function Popover({ anchor, onClose, width, children }: { anchor: HTMLElement; onClose: () => void; width: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(() => place(anchor, width));
  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor.contains(t)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const move = () => setPos(place(anchor, width));
    window.addEventListener("mousedown", down);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", move);
    window.addEventListener("scroll", move, true);
    return () => {
      window.removeEventListener("mousedown", down);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", move);
      window.removeEventListener("scroll", move, true);
    };
  }, [anchor, onClose, width]);
  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{ position: "fixed", left: pos.left, bottom: pos.bottom, width }}
      className="z-[60] overflow-hidden rounded-xl border border-line bg-white py-1 text-sm shadow-xl"
    >
      {children}
    </div>,
    document.body,
  );
}

function place(anchor: HTMLElement, width: number) {
  const r = anchor.getBoundingClientRect();
  return { left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), bottom: window.innerHeight - r.top + 8 };
}

export function PageStrip(p: Props) {
  // Butang yang membuka menu (null = tertutup)
  const [adding, setAdding] = useState<HTMLElement | null>(null);
  const [menu, setMenu] = useState<{ id: string; el: HTMLElement } | null>(null);
  const extra = p.pages.filter((x) => x.kind === "page");
  const hasCover = p.pages.some((x) => x.kind === "cover");
  const full = extra.length >= MAX_PAGES;
  const itemRefs = useRef(new Map<string, HTMLDivElement>());
  const dragRef = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<{ id: string; from: number; to: number; dx: number; shift: number } | null>(null);

  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, pg: PageMeta, from: number) => {
    if (pg.kind !== "page" || e.button !== 0 || p.busy) return;
    const rects = extra.map((x) => itemRefs.current.get(x.id)!.getBoundingClientRect());
    dragRef.current = { id: pg.id, from, pointerId: e.pointerId, startX: e.clientX, rects, active: false };
    e.currentTarget.setPointerCapture(e.pointerId); // gerakan laju keluar dari kotak tetap dikesan
  };
  const moveDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    if (!d.active) {
      if (Math.abs(dx) < 5) return;
      d.active = true;
      setMenu(null);
    }
    // Kedudukan baharu = bilangan halaman lain yang titik tengahnya di kiri titik tengah halaman diseret
    const r = d.rects[d.from];
    const center = r.left + r.width / 2 + dx;
    const to = d.rects.filter((x, j) => j !== d.from && x.left + x.width / 2 < center).length;
    setDrag({ id: d.id, from: d.from, to, dx, shift: r.width + GAP });
  };
  const endDrag = (e: React.PointerEvent<HTMLButtonElement>, cancel = false) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (!d.active) return;
    suppressClick.current = true;
    if (!cancel && drag && drag.to !== drag.from) p.onReorder(d.id, drag.to);
    setDrag(null);
  };
  // Anjakan setiap halaman tambahan semasa seretan
  const offset = (k: number) => {
    if (!drag || k < 0) return 0;
    if (k === drag.from) return drag.dx;
    if (drag.from < drag.to && k > drag.from && k <= drag.to) return -drag.shift;
    if (drag.from > drag.to && k >= drag.to && k < drag.from) return drag.shift;
    return 0;
  };
  const w = 58;
  const h = Math.round(w / p.aspect);

  return (
    <div className="flex shrink-0 items-end gap-3 overflow-x-auto border-t border-line bg-white px-4 py-3" aria-label="Halaman kad">
      {!hasCover && (
        <button
          type="button"
          onClick={p.onAddCover}
          disabled={p.busy}
          className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-muted hover:text-ink"
          title="Design skrin buka kad sendiri"
        >
          <span className="flex items-center justify-center rounded-lg border-2 border-dashed border-line hover:border-gold-300" style={{ width: w, height: h }}>
            <MailOpen className="size-4" />
          </span>
          + Sampul
        </button>
      )}

      {p.pages.map((pg, i) => {
        const active = pg.id === p.current;
        const pageIdx = extra.indexOf(pg);
        const dragging = drag?.id === pg.id;
        return (
          <div
            key={pg.id}
            ref={(el) => {
              if (el) itemRefs.current.set(pg.id, el);
              else itemRefs.current.delete(pg.id);
            }}
            className={`group relative flex shrink-0 flex-col items-center gap-1 ${dragging ? "z-10" : drag ? "transition-transform duration-200" : ""}`}
            style={drag && pageIdx >= 0 ? { transform: `translateX(${offset(pageIdx)}px)${dragging ? " scale(1.06)" : ""}` } : undefined}
          >
            <button
              type="button"
              onPointerDown={(e) => startDrag(e, pg, pageIdx)}
              onPointerMove={moveDrag}
              onPointerUp={(e) => endDrag(e)}
              onPointerCancel={(e) => endDrag(e, true)}
              onDragStart={(e) => e.preventDefault()} // elak seretan gambar asli pelayar (membatalkan seretan kita)
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                p.onSelect(pg.id);
              }}
              onContextMenu={(e) => {
                if (pg.kind === "main") return;
                e.preventDefault();
                const el = e.currentTarget.parentElement?.querySelector<HTMLElement>("[aria-haspopup=menu]");
                if (el) setMenu({ id: pg.id, el });
              }}
              disabled={p.busy}
              aria-current={active ? "page" : undefined}
              aria-label={`Halaman ${pg.name}`}
              title={pg.kind === "page" ? "Seret untuk susun halaman" : undefined}
              className={`select-none overflow-hidden rounded-lg bg-cream ring-offset-2 transition ${active ? "ring-2 ring-gold-500" : "ring-1 ring-line hover:ring-gold-300"} ${
                pg.kind === "page" ? (dragging ? "cursor-grabbing shadow-lg" : "cursor-grab") : ""
              }`}
              style={{ width: w, height: h }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.thumbs[pg.id] && <img src={p.thumbs[pg.id]} alt="" draggable={false} className="pointer-events-none size-full object-cover" />}
            </button>
            <span className={`max-w-20 truncate text-[11px] ${active ? "font-semibold text-ink" : "text-muted"}`}>
              {pg.kind === "cover" ? "Sampul" : pg.kind === "main" ? "1 · Utama" : `${i + (hasCover ? 0 : 1)} · ${pg.name}`}
            </span>
            {pg.kind !== "main" && (
              <button
                type="button"
                onClick={(e) => {
                  const el = e.currentTarget;
                  setMenu((m) => (m?.id === pg.id ? null : { id: pg.id, el }));
                }}
                aria-label={`Pilihan ${pg.name}`}
                aria-haspopup="menu"
                aria-expanded={menu?.id === pg.id}
                className={`absolute right-0.5 top-0.5 rounded-md bg-white/90 p-0.5 text-muted shadow transition hover:text-ink group-hover:opacity-100 focus:opacity-100 ${
                  menu?.id === pg.id || active ? "opacity-100" : "opacity-0"
                }`}
              >
                <MoreHorizontal className="size-3.5" />
              </button>
            )}
            {menu?.id === pg.id && (
              <Popover anchor={menu.el} onClose={() => setMenu(null)} width={176}>
                {pg.kind === "page" && (
                  <>
                    <MenuBtn icon={Pencil} onClick={() => (setMenu(null), p.onRename(pg.id))}>Nama semula</MenuBtn>
                    <MenuBtn icon={Copy} disabled={full} onClick={() => (setMenu(null), p.onDuplicate(pg.id))}>Gandakan</MenuBtn>
                    <MenuBtn icon={ChevronLeft} disabled={pageIdx === 0} onClick={() => (setMenu(null), p.onMove(pg.id, -1))}>Alih ke kiri</MenuBtn>
                    <MenuBtn icon={ChevronRight} disabled={pageIdx === extra.length - 1} onClick={() => (setMenu(null), p.onMove(pg.id, 1))}>Alih ke kanan</MenuBtn>
                  </>
                )}
                <MenuBtn icon={Trash2} danger onClick={() => (setMenu(null), p.onDelete(pg.id))}>
                  {pg.kind === "cover" ? "Buang sampul" : "Padam halaman"}
                </MenuBtn>
              </Popover>
            )}
          </div>
        );
      })}

      <div className="relative shrink-0">
        <button
          type="button"
          onClick={(e) => {
            const el = e.currentTarget;
            setAdding((a) => (a ? null : el));
          }}
          aria-haspopup="menu"
          aria-expanded={!!adding}
          disabled={p.busy || full}
          title={full ? `Maksimum ${MAX_PAGES} halaman tambahan` : "Tambah halaman"}
          className="flex flex-col items-center gap-1 text-[11px] text-muted hover:text-ink disabled:opacity-40"
        >
          <span className="flex items-center justify-center rounded-lg border-2 border-dashed border-line hover:border-gold-300" style={{ width: w, height: h }}>
            <Plus className="size-5" />
          </span>
          Halaman
        </button>
        {adding && (
          <Popover anchor={adding} onClose={() => setAdding(null)} width={240}>
            <p className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Tambah halaman</p>
            {PAGE_PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => {
                  setAdding(null);
                  p.onAdd(pr.id);
                }}
                className="block w-full px-4 py-2 text-left hover:bg-cream"
              >
                <span className="block text-sm font-medium">{pr.label}</span>
                <span className="block text-xs text-muted">{pr.desc}</span>
              </button>
            ))}
          </Popover>
        )}
      </div>
    </div>
  );
}

function MenuBtn({ icon: Icon, children, onClick, disabled, danger }: { icon: typeof Plus; children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      role="menuitem"
      className={`flex w-full items-center gap-2 px-3 py-2 text-left disabled:opacity-40 ${danger ? "text-red-600 hover:bg-red-50" : "hover:bg-cream"}`}
    >
      <Icon className="size-4" /> {children}
    </button>
  );
}
