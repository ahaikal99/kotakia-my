"use client";

import { useEffect, useRef, useState } from "react";
import { googleFontsUrl, uploadedFontFaces, type FontLike } from "@/lib/font-css";

type Preview = { canvas: Record<string, unknown>; width: number; height: number };

// Thumbnail template yang dilukis semula dengan nilai contoh (Arif & Najihah) apabila kelihatan,
// supaya pelawat tidak nampak {{medan}}. Thumbnail asal dipaparkan dahulu sebagai sandaran.
export function TemplatePreview({
  preview,
  thumb,
  fonts,
  sample,
  alt,
  className,
  eager,
}: {
  preview: Preview | null;
  thumb: string | null;
  fonts: FontLike[];
  sample: Record<string, string>;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!preview || !el) return;
    let cancelled = false;
    let url: string | null = null;
    const run = async () => {
      const variants = ["400", "700", "italic 400", "600"];
      await Promise.allSettled(fonts.flatMap((f) => variants.map((v) => document.fonts.load(`${v} 40px "${f.family}"`))));
      const { renderCardPreview } = await import("@/components/card-app/render");
      url = await renderCardPreview(preview.canvas, preview.width, preview.height, sample);
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
      } else setSrc(url);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run().catch(() => {}); // gagal: kekal dengan thumbnail asal
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  }, [preview, fonts, sample]);

  const shown = src ?? thumb;
  return (
    <div ref={ref} className={className}>
      {shown && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={shown}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          className={`size-full object-cover object-top transition-[filter] duration-500 group-hover:scale-[1.03] ${src || !preview ? "" : "blur-[2px]"}`}
        />
      )}
    </div>
  );
}

// Muat CSS font sekali untuk semua pratonton (Google Fonts + font muat naik)
export function PreviewFonts({ fonts }: { fonts: FontLike[] }) {
  const css = googleFontsUrl(fonts);
  const faces = uploadedFontFaces(fonts);
  return (
    <>
      {css && <link rel="stylesheet" href={css} />}
      {faces && <style>{faces}</style>}
    </>
  );
}
