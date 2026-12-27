import { FabricImage, type FabricObject, type StaticCanvas } from "fabric";

// Sokongan GIF bergerak.
// - Kad tetamu: render.ts memaparkan GIF sebagai <img> asal (pelayar memainkannya).
// - Editor: frame dinyahkod dengan WebCodecs ImageDecoder dan dilukis ganti elemen
//   gambar. `src` objek tidak berubah, jadi JSON design kekal merujuk fail GIF asal.
//   Pelayar tanpa ImageDecoder memaparkan frame pertama sahaja.

export const isGifSrc = (src: string | undefined | null) => !!src && (/^data:image\/gif[;,]/i.test(src) || /\.gif(?:[?#]|$)/i.test(src));

export const isGifImage = (o: FabricObject): o is FabricImage => o instanceof FabricImage && isGifSrc(o.getSrc());

type Frames = { bitmaps: ImageBitmap[]; ends: number[]; total: number };
const MAX_FRAMES = 400;
const cache = new Map<string, Promise<Frames | null>>();

async function decode(src: string): Promise<Frames | null> {
  if (typeof ImageDecoder === "undefined") return null;
  try {
    const data = await (await fetch(src)).arrayBuffer();
    const dec = new ImageDecoder({ data, type: "image/gif" });
    await dec.tracks.ready;
    const count = Math.min(MAX_FRAMES, dec.tracks.selectedTrack?.frameCount ?? 0);
    if (count < 2) {
      dec.close();
      return null; // GIF satu frame: tiada apa untuk dimainkan
    }
    const bitmaps: ImageBitmap[] = [];
    const ends: number[] = [];
    let t = 0;
    for (let i = 0; i < count; i++) {
      const { image } = await dec.decode({ frameIndex: i });
      // Tempoh dalam mikrosaat; pelayar menganggap < 20ms sebagai 100ms
      const ms = (image.duration ?? 0) / 1000;
      t += ms >= 20 ? ms : 100;
      ends.push(t);
      bitmaps.push(await createImageBitmap(image));
      image.close();
    }
    dec.close();
    return { bitmaps, ends, total: t };
  } catch {
    return null;
  }
}

const frames = (src: string) => {
  let p = cache.get(src);
  if (!p) cache.set(src, (p = decode(src)));
  return p;
};

type GifState = { __gifFrame?: ImageBitmap; __gifIdx?: number };

// Lukis frame semasa (jika ada) menggantikan elemen gambar asal.
let patched = false;
function patchRender() {
  if (patched) return;
  patched = true;
  const proto = FabricImage.prototype as unknown as { _renderFill: (ctx: CanvasRenderingContext2D) => void; _element: unknown };
  const orig = proto._renderFill;
  proto._renderFill = function (this: typeof proto & GifState, ctx) {
    const f = this.__gifFrame;
    if (!f) return orig.call(this, ctx);
    const el = this._element;
    this._element = f;
    try {
      orig.call(this, ctx);
    } finally {
      this._element = el;
    }
  };
}

/** Mainkan semua GIF di atas kanvas editor. Pulangkan fungsi untuk berhenti. */
export function playGifs(canvas: StaticCanvas) {
  patchRender();
  const loaded = new Map<string, Frames | null>();
  let raf = 0;
  const start = performance.now();

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    let changed = false;
    for (const o of canvas.getObjects()) {
      if (!isGifImage(o)) continue;
      const src = o.getSrc();
      if (!loaded.has(src)) {
        loaded.set(src, null);
        frames(src).then((f) => loaded.set(src, f));
        continue;
      }
      const f = loaded.get(src);
      if (!f) continue;
      const t = (now - start) % f.total;
      let i = 0;
      while (f.ends[i] <= t) i++;
      const s = o as unknown as GifState & FabricObject;
      if (s.__gifIdx === i) continue;
      s.__gifIdx = i;
      s.__gifFrame = f.bitmaps[i];
      o.dirty = true;
      changed = true;
    }
    if (changed) canvas.requestRenderAll();
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
