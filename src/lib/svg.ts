// Chrome tidak melukis SVG tanpa width/height intrinsik apabila Fabric guna
// drawImage(sumber-segi-empat) pada kanvas besar. Pastikan elemen <svg> akar
// sentiasa ada width & height (diambil dari viewBox), dan pulangkan dimensinya.
export function normalizeSvg(svg: string): { svg: string; width: number | null; height: number | null } {
  const m = svg.match(/<svg\b[^>]*>/i);
  if (!m) return { svg, width: null, height: null };
  const tag = m[0];
  const attr = (name: string) => tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1];
  const px = (v?: string) => (v && /^\s*[\d.]+\s*(px)?\s*$/i.test(v) ? parseFloat(v) : null);

  let width = px(attr("width"));
  let height = px(attr("height"));
  if (width && height) return { svg, width: Math.round(width), height: Math.round(height) };

  const vb = attr("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const vw = vb && vb.length === 4 && vb[2] > 0 ? vb[2] : null;
  const vh = vb && vb.length === 4 && vb[3] > 0 ? vb[3] : null;
  if (vw && vh) {
    // Kekalkan nisbah jika hanya satu dimensi diberi
    if (width && !height) height = (width * vh) / vw;
    else if (height && !width) width = (height * vw) / vh;
    else {
      width = vw;
      height = vh;
    }
  } else {
    width ??= 300;
    height ??= 150;
  }
  const cleaned = tag.replace(/\s(width|height)\s*=\s*["'][^"']*["']/gi, "");
  const fixed = cleaned.replace(/^<svg\b/i, `<svg width="${+width.toFixed(2)}" height="${+height.toFixed(2)}"`);
  return { svg: svg.replace(tag, fixed), width: Math.round(width), height: Math.round(height) };
}
