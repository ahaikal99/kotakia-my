import { cache, StaticCanvas, Textbox } from "fabric";
import { FIELD_RE } from "@/components/editor/constants";
import "@/components/editor/fabric-utils"; // daftar customProperties

// Render design kepada gambar (blob URL). Medan {{...}} diganti dengan nilai kad.
export async function renderCardImage(json: object, W: number, H: number, values: Record<string, string>, keepMissing: boolean) {
  const el = document.createElement("canvas");
  const sc = new StaticCanvas(el, { width: W, height: H, enableRetinaScaling: false });
  await sc.loadFromJSON(json);
  cache.clearFontCache();
  sc.getObjects().forEach((o) => {
    if (o instanceof Textbox) {
      o.set("text", o.text.replace(FIELD_RE, (_, k: string) => values[k] ?? (keepMissing ? `{{${k}}}` : "")));
      o.initDimensions();
    }
  });
  sc.renderAll();
  const blob = await new Promise<Blob | null>((resolve) => sc.getElement().toBlob(resolve, "image/jpeg", 0.92));
  await sc.dispose();
  return blob ? URL.createObjectURL(blob) : null;
}
