"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

// Panel bawah gaya app: naik dari bawah, leret ke bawah / ketik latar / Escape untuk tutup
export function BottomSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={`absolute inset-0 z-40 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={{ transform: open ? `translateY(${drag}px)` : "translateY(105%)", transition: dragging ? "none" : undefined }}
        className="card-sheet absolute inset-x-0 bottom-0 flex max-h-[88%] flex-col rounded-t-[28px] shadow-2xl outline-none transition-transform duration-300 ease-out"
      >
        <div
          className="cursor-grab touch-none px-6 pb-2 pt-3"
          onPointerDown={(e) => {
            start.current = e.clientY;
            setDragging(true);
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => start.current !== null && setDrag(Math.max(0, e.clientY - start.current))}
          onPointerUp={() => {
            if (drag > 90) onClose();
            start.current = null;
            setDragging(false);
            setDrag(0);
          }}
        >
          <div className="mx-auto h-1.5 w-10 rounded-full bg-current opacity-20" />
          <div className="mt-3 flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Tutup" className="card-soft rounded-full p-2">
              <X className="size-4" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-2">{children}</div>
      </div>
    </div>
  );
}
