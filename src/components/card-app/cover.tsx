"use client";

import { LoaderCircle, MailOpen } from "lucide-react";
import { openingMs, type OpeningId } from "@/lib/card-animation";
import { AnimatedDesign } from "./animated-design";
import type { CardLayer } from "./render";

type Props = {
  opening: OpeningId;
  opened: boolean;
  onOpen: () => void;
  img: string | null;
  title: string;
  date?: string;
  guest?: string;
  preview: boolean;
  /** Sampul yang didesign dalam editor (menggantikan sampul lalai) */
  designed?: { layers: CardLayer[] | null; width: number; height: number };
};

// Design sampul memenuhi skrin (seperti object-fit: cover), animasi sampul terus dimainkan
function CoverStage({ designed }: { designed: NonNullable<Props["designed"]> }) {
  const { layers, width, height } = designed;
  return (
    <div className="card-cover absolute inset-0 overflow-clip [container-type:size]">
      {layers ? (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: `max(100cqw, calc(100cqh * ${width / height}))`, aspectRatio: `${width} / ${height}` }}
        >
          <AnimatedDesign layers={layers} width={width} height={height} playing alt="" />
        </div>
      ) : (
        <div className="flex size-full items-center justify-center">
          <LoaderCircle className="size-8 animate-spin opacity-40" />
        </div>
      )}
    </div>
  );
}

// Seluruh sampul ialah butang (design sampul sudah ada grafik butangnya sendiri)
function TapToOpen({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Buka Kad"
      className="co-content absolute inset-0 z-30 cursor-pointer focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-[var(--card-accent)]"
    />
  );
}

type Side = "l" | "r" | "t" | "b";
// Separuh kiri/kanan/atas/bawah: isi 200% panel & lekat pada sisinya supaya gambar bersambung
const HALF: Record<Side, string> = {
  l: "inset-y-0 left-0 w-[200%]",
  r: "inset-y-0 right-0 w-[200%]",
  t: "inset-x-0 top-0 h-[200%]",
  b: "inset-x-0 bottom-0 h-[200%]",
};

// Latar kabur dari design kad. `side` untuk panel separuh (pintu / tirai / belah) supaya gambar bersambung.
function Backdrop({ img, side }: { img: string | null; side?: Side }) {
  if (!img) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={img}
      alt=""
      aria-hidden
      className={`card-fade-in pointer-events-none absolute max-w-none scale-110 object-cover opacity-35 blur-md ${
        side ? `${HALF[side]} ${side === "l" || side === "r" ? "h-full" : "w-full"}` : "inset-0 size-full"
      }`}
    />
  );
}

// Animasi satu panel: peralihan CSS (kelas .co-s-* dalam globals.css = keadaan akhir)
const SINGLE: Partial<Record<OpeningId, { ease: string; fadeFrom?: number }>> = {
  slide: { ease: "ease" },
  fade: { ease: "ease" },
  zoom: { ease: "cubic-bezier(.4,0,.2,1)", fadeFrom: 0.35 },
  flip: { ease: "cubic-bezier(.5,0,.5,1)", fadeFrom: 0.6 },
  book: { ease: "cubic-bezier(.6,.05,.3,1)", fadeFrom: 0.65 },
  iris: { ease: "cubic-bezier(.6,0,.4,1)" },
  blur: { ease: "ease-out", fadeFrom: 0.3 },
};

function Content({ title, date, guest, onOpen, seal }: Pick<Props, "title" | "date" | "guest" | "onOpen"> & { seal?: boolean }) {
  return (
    <div className="co-content relative z-10 flex flex-col items-center px-8 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.35em] opacity-70">Jemputan</p>
      <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight">{title}</h1>
      {date && <p className="mt-3 text-sm opacity-80">{date}</p>}
      {guest && (
        <div className="mt-10">
          <p className="text-xs opacity-60">Kepada</p>
          <p className="mt-1 text-lg font-semibold">{guest}</p>
        </div>
      )}
      {!seal && (
        <button
          type="button"
          onClick={onOpen}
          className="card-accent mt-10 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-lg transition active:scale-95"
        >
          <MailOpen className="size-4" /> Buka Kad
        </button>
      )}
    </div>
  );
}

export function Cover(p: Props) {
  const { opening, opened, img, preview, designed } = p;
  const ms = openingMs(opening);
  const note = preview && <p className="co-content absolute bottom-8 z-10 w-full text-center text-xs opacity-60">Pratonton admin · data contoh</p>;
  // Selepas animasi tamat, sembunyikan sepenuhnya supaya tidak menghalang sentuhan
  const shell = {
    style: { transition: `visibility 0s linear ${opened ? ms : 0}ms` },
    className: `absolute inset-0 z-50 overflow-clip ${opened ? "co-open pointer-events-none invisible" : ""}`,
    "aria-hidden": opened,
  };

  const single = SINGLE[opening];
  if (single) {
    // Pusing (flip / buku): pudar hanya di hujung supaya gerakan 3D kelihatan
    const f = single.fadeFrom ?? 0;
    const props = ["transform", "filter", "clip-path"].map((x) => `${x} ${ms}ms ${single.ease}`);
    return (
      <div
        {...shell}
        style={{ transition: [...props, `opacity ${Math.round(ms * (1 - f))}ms ease ${Math.round(ms * f)}ms`, `visibility 0s linear ${opened ? ms : 0}ms`].join(", ") }}
        className={`card-cover co-s co-s-${opening} isolate flex flex-col items-center justify-center ${shell.className}`}
      >
        {designed ? (
          <>
            <CoverStage designed={designed} />
            <TapToOpen onOpen={p.onOpen} />
          </>
        ) : (
          <>
            <Backdrop img={img} />
            <Content {...p} />
          </>
        )}
        {note}
      </div>
    );
  }

  if (opening === "doors" || opening === "curtain" || opening === "split") {
    const door = opening === "doors";
    const sides: [Side, Side] = opening === "split" ? ["t", "b"] : ["l", "r"];
    const pos: Record<Side, string> = { l: "inset-y-0 left-0 w-1/2", r: "inset-y-0 right-0 w-1/2", t: "inset-x-0 top-0 h-1/2", b: "inset-x-0 bottom-0 h-1/2" };
    const edge: Record<Side, string> = { l: "inset-y-0 right-0 w-px", r: "inset-y-0 left-0 w-px", t: "inset-x-0 bottom-0 h-px", b: "inset-x-0 top-0 h-px" };
    const anim = (side: Side) =>
      door ? `co-door co-door-${side} ${side === "l" ? "origin-left" : "origin-right"}` : opening === "split" ? `co-split co-split-${side}` : `co-curtain co-curtain-${side}`;
    const panel = (side: Side) => (
      <div key={side} className={`card-cover absolute overflow-clip ${pos[side]} ${anim(side)}`}>
        {designed ? (
          <div className={`absolute ${HALF[side]}`}>
            <CoverStage designed={designed} />
          </div>
        ) : (
          <Backdrop img={img} side={side} />
        )}
        {designed || opening === "split" ? null : door ? (
          <>
            {/* Bingkai & pemegang pintu */}
            <div className={`absolute inset-4 rounded-t-[999px] border-2 opacity-40 ${side === "l" ? "right-2" : "left-2"}`} style={{ borderColor: "var(--card-accent)" }} />
            <span className={`absolute top-[74%] size-3 rounded-full shadow ${side === "l" ? "right-4" : "left-4"}`} style={{ background: "var(--card-accent)" }} />
          </>
        ) : (
          <div
            className="absolute inset-0 opacity-60"
            style={{
              background:
                "repeating-linear-gradient(90deg, rgba(0,0,0,.10) 0 4%, rgba(255,255,255,.06) 4% 8%, rgba(0,0,0,.02) 8% 12%)",
            }}
          />
        )}
        <div className={`absolute opacity-30 ${edge[side]}`} style={{ background: "var(--card-ink)" }} />
      </div>
    );
    return (
      <div {...shell} style={{ ...shell.style, color: "var(--card-ink)" }} className={`isolate flex items-center justify-center ${shell.className}`}>
        {sides.map(panel)}
        {designed ? <TapToOpen onOpen={p.onOpen} /> : <Content {...p} />}
        {note}
      </div>
    );
  }

  // Sampul surat: penutup segi tiga terbuka ke atas, kemudian sampul turun
  return (
    <div {...shell} style={{ ...shell.style, color: "var(--card-ink)" }} className={`isolate ${shell.className}`}>
      <div className="co-envelope-body card-cover absolute inset-0 flex flex-col items-center justify-end pb-[18%]">
        {designed ? <CoverStage designed={designed} /> : (
          <>
            <Backdrop img={img} />
            <Content {...p} seal />
          </>
        )}
        {note}
      </div>
      {/* Sampul design sendiri: penutup lebih kecil supaya tidak menutup kandungan sampul */}
      <div className={`absolute inset-x-0 top-0 drop-shadow-[0_10px_14px_rgba(0,0,0,0.18)] ${designed ? "h-[16%]" : "h-[44%]"}`}>
        <div
          className="co-flap card-cover absolute inset-0"
          style={{
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
            backgroundColor: "color-mix(in srgb, var(--card-accent) 14%, var(--card-surface))",
          }}
        />
      </div>
      {/* Mohor lilin = butang buka (sampul design sendiri: seluruh skrin boleh ditekan) */}
      {designed && <TapToOpen onOpen={p.onOpen} />}
      <button
        hidden={!!designed}
        type="button"
        onClick={p.onOpen}
        aria-label="Buka Kad"
        className="co-content card-accent absolute left-1/2 top-[44%] z-20 flex size-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full text-[10px] font-semibold uppercase tracking-widest shadow-xl ring-4 ring-black/5 transition active:scale-95"
      >
        <MailOpen className="mb-0.5 size-5" />
        Buka
      </button>
    </div>
  );
}
