// Bina URL Google Fonts dan CSS @font-face untuk senarai font (boleh guna di server & browser)
export type FontLike = { family: string; source: "google" | "upload"; googleSpec: string | null; fileUrl: string | null };

export function googleFontsUrl(fonts: FontLike[]) {
  const families = fonts
    .filter((f) => f.source === "google")
    .map((f) => `family=${f.family.trim().replace(/ /g, "+")}${f.googleSpec ? `:${f.googleSpec}` : ""}`);
  return families.length ? `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap` : null;
}

export function uploadedFontFaces(fonts: FontLike[]) {
  return fonts
    .filter((f) => f.source === "upload" && f.fileUrl)
    .map((f) => `@font-face{font-family:${JSON.stringify(f.family)};src:url(${JSON.stringify(f.fileUrl)});font-display:swap;}`)
    .join("\n");
}
