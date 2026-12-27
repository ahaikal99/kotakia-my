import { type FabricObject, Group, Rect, Textbox } from "fabric";
import { parseSlot, SLOT_KINDS, type SlotKind } from "@/lib/card-slots";

// Kawasan kandungan dalam editor: kotak bergaris putus-putus + label.
// Hanya kotak ini yang dilihat dalam editor; di kad tetamu ia diganti dengan kandungan sebenar.
const TITLES: Record<SlotKind, string> = { schedule: "TENTATIF MAJLIS", gallery: "GALERI GAMBAR", video: "VIDEO PRA-PERKAHWINAN", wishes: "UCAPAN TETAMU" };

export const isSlot = (o: FabricObject | null | undefined) => !!o && !!parseSlot(o.get("slot"));

export function slotSize(kind: SlotKind, W: number, H: number) {
  if (kind === "video") return { w: W * 0.84, h: W * 0.84 * (9 / 16) };
  if (kind === "gallery") return { w: W * 0.82, h: Math.min(H * 0.52, W * 0.82 * 1.25) };
  return { w: W * 0.82, h: H * 0.56 };
}

export function makeSlot(kind: SlotKind, W: number, H: number, accent = "#c9a24a", ink = "#1c1914") {
  const { w, h } = slotSize(kind, W, H);
  const meta = SLOT_KINDS.find((k) => k.id === kind)!;
  const box = new Rect({
    width: w,
    height: h,
    rx: 36,
    ry: 36,
    fill: `${accent}1f`,
    stroke: accent,
    strokeWidth: 5,
    strokeDashArray: [22, 14],
    strokeUniform: true,
    originX: "center",
    originY: "center",
  });
  const title = new Textbox(TITLES[kind], {
    width: w * 0.85,
    fontSize: Math.max(28, Math.round(W * 0.03)),
    fontFamily: "Montserrat",
    fontWeight: "600",
    charSpacing: 300,
    textAlign: "center",
    fill: accent,
    originX: "center",
    originY: "center",
    top: -Math.round(W * 0.025),
  });
  const hint = new Textbox(meta.hint, {
    width: w * 0.8,
    fontSize: Math.max(22, Math.round(W * 0.022)),
    fontFamily: "Montserrat",
    textAlign: "center",
    fill: ink,
    opacity: 0.6,
    originX: "center",
    originY: "center",
    top: Math.round(W * 0.03),
  });
  const g = new Group([box, title, hint]);
  g.set({ name: meta.label, slot: kind });
  return g;
}
