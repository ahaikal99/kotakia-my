"use client";

import { useEffect, useRef, useState } from "react";
import { ActiveSelection, cache, FabricImage, type FabricObject, Group, Rect, Textbox } from "fabric";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  CaseUpper,
  Copy,
  FlipHorizontal2,
  Italic,
  Lock,
  LockOpen,
  Trash2,
  Underline,
  Wallpaper,
} from "lucide-react";
import type { EditorApi } from "./editor";
import { FIELD_RE, SWATCHES, type EditorFont } from "./constants";
import { applyLock, objectLabel } from "./fabric-utils";
import { CanvasAnimation, CanvasMusic, ObjectAnimation } from "./animation-panel";
import { applyButtonStyle, buttonParts, isButton, layoutButton } from "./button";
import { BUTTON_ACTIONS, BUTTON_STYLES, parseButton, safeUrl, type ButtonAction } from "@/lib/card-button";

export function PropertiesPanel({ api }: { api: EditorApi }) {
  const c = api.canvas;
  const active = c.getActiveObject();

  return (
    <aside className="w-72 shrink-0 overflow-y-auto border-l border-line bg-white">
      {active ? <ObjectProps key={objectKey(active)} api={api} obj={active} /> : <CanvasInfo api={api} />}
    </aside>
  );
}

const keys = new WeakMap<FabricObject, number>();
let seq = 0;
function objectKey(o: FabricObject) {
  if (!keys.has(o)) keys.set(o, ++seq);
  return keys.get(o)!;
}

// Simpan ke sejarah selepas pengguna berhenti mengubah (elak satu langkah undo untuk setiap piksel)
function useDebouncedCommit(api: EditorApi) {
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  return () => {
    api.canvas.requestRenderAll();
    api.refresh();
    window.clearTimeout(t.current);
    t.current = window.setTimeout(api.commit, 400);
  };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-4">
      <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h4>
      {children}
    </section>
  );
}

// ---------- Tiada objek dipilih ----------
function CanvasInfo({ api }: { api: EditorApi }) {
  const shortcuts = [
    ["Klik dua kali", "Edit teks"],
    ["⌘/Ctrl + Z", "Undo"],
    ["⇧ + ⌘/Ctrl + Z", "Redo"],
    ["⌘/Ctrl + D", "Gandakan"],
    ["⌘/Ctrl + S", "Simpan"],
    ["Delete", "Padam"],
    ["Anak panah", "Alih 1px (⇧ = 10px)"],
    ["Esc", "Nyahpilih"],
  ];
  return (
    <>
      <Section title="Kanvas">
        <p className="text-sm font-medium">{api.size.label}</p>
        <p className="text-xs text-muted">
          {api.size.width} × {api.size.height} px · {api.canvas.getObjects().length} objek
        </p>
        <p className="mt-3 rounded-xl bg-cream p-3 text-xs leading-relaxed text-muted">
          Pilih mana-mana objek di kanvas untuk ubah warna, font, saiz dan kedudukan.
        </p>
      </Section>
      <Section title="Animasi kad">
        <CanvasAnimation api={api} />
      </Section>
      <Section title="Lagu latar">
        <CanvasMusic api={api} />
      </Section>
      <Section title="Pintasan papan kekunci">
        <dl className="space-y-2 text-xs">
          {shortcuts.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt>
                <kbd className="rounded border border-line bg-cream px-1.5 py-0.5 font-sans text-[11px]">{k}</kbd>
              </dt>
              <dd className="text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}

// ---------- Objek dipilih ----------
function ObjectProps({ api, obj }: { api: EditorApi; obj: FabricObject }) {
  const c = api.canvas;
  const change = useDebouncedCommit(api);
  const multi = obj instanceof ActiveSelection;
  const locked = !!obj.get("locked");
  const isText = obj instanceof Textbox;
  const isImage = obj instanceof FabricImage;
  const isGroup = obj instanceof Group && !multi;

  const set = (props: Record<string, unknown>) => {
    obj.set(props);
    obj.setCoords();
    change();
  };

  const duplicate = async () => {
    const copy = await obj.clone();
    copy.set({ left: obj.left + 40, top: obj.top + 40 });
    if (copy instanceof ActiveSelection) {
      copy.canvas = c;
      copy.forEachObject((o) => c.add(o));
      copy.setCoords();
    } else {
      c.add(copy);
    }
    c.setActiveObject(copy);
    c.requestRenderAll();
  };
  const remove = () => {
    c.getActiveObjects().forEach((o) => c.remove(o));
    c.discardActiveObject();
    c.requestRenderAll();
  };
  const toggleLock = () => {
    applyLock(obj, !locked);
    c.requestRenderAll();
    api.commit();
  };
  const order = (to: "front" | "back") => {
    if (to === "front") c.bringObjectToFront(obj);
    else c.sendObjectToBack(obj);
    c.requestRenderAll();
    api.commit();
  };

  const align = (where: "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom") => {
    const br = obj.getBoundingRect();
    if (where === "left") obj.set("left", obj.left - br.left);
    if (where === "right") obj.set("left", obj.left + (c.width - br.left - br.width));
    if (where === "top") obj.set("top", obj.top - br.top);
    if (where === "bottom") obj.set("top", obj.top + (c.height - br.top - br.height));
    if (where === "hcenter") c.centerObjectH(obj);
    if (where === "vcenter") c.centerObjectV(obj);
    obj.setCoords();
    c.requestRenderAll();
    api.commit();
  };

  const br = obj.getBoundingRect();

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{multi ? `${c.getActiveObjects().length} objek dipilih` : objectLabel(obj)}</p>
          <p className="text-[11px] text-muted">{multi ? "Pilihan berbilang" : typeLabel(obj)}</p>
        </div>
        <div className="flex shrink-0">
          <Tool label="Gandakan (⌘D)" onClick={duplicate}>
            <Copy className="size-4" />
          </Tool>
          {!multi && (
            <Tool label={locked ? "Buka kunci" : "Kunci"} onClick={toggleLock} active={locked}>
              {locked ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
            </Tool>
          )}
          <Tool label="Padam" onClick={remove} danger>
            <Trash2 className="size-4" />
          </Tool>
        </div>
      </div>

      {locked && (
        <p className="mx-4 mt-3 rounded-lg bg-gold-50 px-3 py-2 text-xs text-gold-800">
          Objek ini dikunci. Buka kunci untuk alih atau ubah saiz.
        </p>
      )}

      {isText && <TextProps obj={obj} change={change} fonts={api.fonts} />}

      {isButton(obj) && !multi && <ButtonProps obj={obj} change={change} fonts={api.fonts} isCover={api.currentPage.kind === "cover"} />}
      {!isText && !isImage && !multi && !isButton(obj) && <ShapeProps obj={obj} isGroup={isGroup} change={change} />}

      {isImage && (
        <Section title="Gambar">
          <div className="grid grid-cols-2 gap-2">
            <SmallBtn onClick={() => set({ flipX: !obj.flipX })}>
              <FlipHorizontal2 className="size-4" /> Terbalik
            </SmallBtn>
            <SmallBtn
              onClick={() => {
                const s = Math.max(c.width / obj.width, c.height / obj.height);
                obj.set({ scaleX: s, scaleY: s, angle: 0, left: c.width / 2, top: c.height / 2, name: "Gambar latar" });
                c.sendObjectToBack(obj);
                applyLock(obj, true);
                change();
              }}
            >
              <Wallpaper className="size-4" /> Jadikan latar
            </SmallBtn>
          </div>
        </Section>
      )}

      <Section title="Jajar pada kanvas">
        <div className="grid grid-cols-6 gap-1">
          <Tool label="Kiri" onClick={() => align("left")}><AlignStartVertical className="size-4" /></Tool>
          <Tool label="Tengah (mendatar)" onClick={() => align("hcenter")}><AlignCenterVertical className="size-4" /></Tool>
          <Tool label="Kanan" onClick={() => align("right")}><AlignEndVertical className="size-4" /></Tool>
          <Tool label="Atas" onClick={() => align("top")}><AlignStartHorizontal className="size-4" /></Tool>
          <Tool label="Tengah (menegak)" onClick={() => align("vcenter")}><AlignCenterHorizontal className="size-4" /></Tool>
          <Tool label="Bawah" onClick={() => align("bottom")}><AlignEndHorizontal className="size-4" /></Tool>
        </div>
        {!multi && (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <SmallBtn onClick={() => order("front")}>
              <ArrowUpToLine className="size-4" /> Paling depan
            </SmallBtn>
            <SmallBtn onClick={() => order("back")}>
              <ArrowDownToLine className="size-4" /> Paling belakang
            </SmallBtn>
          </div>
        )}
      </Section>

      {!multi && (
        <Section title="Kedudukan & saiz">
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="X" value={br.left} onCommit={(v) => set({ left: obj.left + (v - br.left) })} disabled={locked} />
            <NumberField label="Y" value={br.top} onCommit={(v) => set({ top: obj.top + (v - br.top) })} disabled={locked} />
            <NumberField
              label="L"
              value={obj.getScaledWidth()}
              min={1}
              disabled={locked}
              onCommit={(v) => (isText ? set({ width: v / obj.scaleX }) : set({ scaleX: v / obj.width }))}
            />
            <NumberField
              label="T"
              value={obj.getScaledHeight()}
              min={1}
              disabled={locked || isText}
              onCommit={(v) => set({ scaleY: v / obj.height })}
            />
            <NumberField label="Putar°" value={obj.angle} onCommit={(v) => { obj.rotate(v % 360); obj.setCoords(); change(); }} disabled={locked} />
          </div>
        </Section>
      )}

      <Section title="Kelegapan">
        <Slider value={Math.round(obj.opacity * 100)} min={0} max={100} suffix="%" onChange={(v) => set({ opacity: v / 100 })} />
      </Section>

      {!multi && (
        <Section title="Animasi">
          <ObjectAnimation api={api} obj={obj} change={change} />
        </Section>
      )}
    </>
  );
}

function typeLabel(o: FabricObject) {
  if (o instanceof Textbox) return /\{\{.+?\}\}/.test(o.text) ? "Teks · medan dinamik" : "Teks";
  if (o instanceof FabricImage) return "Gambar";
  if (o instanceof Group) return "Kumpulan";
  return "Bentuk";
}

// ---------- Teks ----------
function TextProps({ obj, change, fonts }: { obj: Textbox; change: () => void; fonts: EditorFont[] }) {
  const set = (props: Partial<Textbox>) => {
    obj.set(props);
    obj.setCoords();
    change();
  };
  const fields = [...obj.text.matchAll(FIELD_RE)].map((m) => m[1]);

  const setFont = async (family: string) => {
    await document.fonts.load(`40px "${family}"`);
    cache.clearFontCache(family);
    obj.set("fontFamily", family);
    obj.initDimensions();
    obj.setCoords();
    change();
  };

  const bold = obj.fontWeight === "bold" || Number(obj.fontWeight) >= 600;

  return (
    <Section title="Teks">
      {fields.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {fields.map((f) => (
            <span key={f} className="rounded-md bg-gold-50 px-2 py-0.5 font-mono text-[11px] text-gold-800">
              {`{{${f}}}`}
            </span>
          ))}
        </div>
      )}

      <select
        value={obj.fontFamily}
        onChange={(e) => setFont(e.target.value)}
        className="mb-2 w-full rounded-lg border border-line px-2.5 py-2 text-sm outline-none focus:border-gold-400"
        style={{ fontFamily: `"${obj.fontFamily}"` }}
      >
        {/* Font semasa mungkin sudah dinyahaktifkan: kekalkan dalam senarai */}
        {!fonts.some((f) => f.family === obj.fontFamily) && <option value={obj.fontFamily}>{obj.fontFamily}</option>}
        {[...new Set(fonts.map((f) => f.group))].map((g) => (
          <optgroup key={g} label={g}>
            {fonts.filter((f) => f.group === g).map((f) => (
              <option key={f.family} value={f.family} style={{ fontFamily: `"${f.family}"` }}>
                {f.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <div className="flex gap-2">
        <div className="w-24">
          <NumberField label="Saiz" value={obj.fontSize} min={6} onCommit={(v) => set({ fontSize: v })} />
        </div>
        <div className="flex flex-1 justify-end gap-0.5">
          <Tool label="Tebal" active={bold} onClick={() => set({ fontWeight: bold ? "400" : "700" })}>
            <Bold className="size-4" />
          </Tool>
          <Tool label="Condong" active={obj.fontStyle === "italic"} onClick={() => set({ fontStyle: obj.fontStyle === "italic" ? "normal" : "italic" })}>
            <Italic className="size-4" />
          </Tool>
          <Tool label="Garis bawah" active={obj.underline} onClick={() => set({ underline: !obj.underline })}>
            <Underline className="size-4" />
          </Tool>
          <Tool
            label="HURUF BESAR"
            onClick={() => {
              const upper = obj.text.replace(/(\{\{[^}]+\}\})|[^{}]+/g, (m, f) => (f ? m : m.toUpperCase()));
              set({ text: upper === obj.text ? obj.text.toLowerCase() : upper });
            }}
          >
            <CaseUpper className="size-4" />
          </Tool>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1">
        {(
          [
            ["left", AlignLeft],
            ["center", AlignCenter],
            ["right", AlignRight],
            ["justify", AlignJustify],
          ] as const
        ).map(([a, Icon]) => (
          <Tool key={a} label={`Jajar ${a}`} active={obj.textAlign === a} onClick={() => set({ textAlign: a })}>
            <Icon className="size-4" />
          </Tool>
        ))}
      </div>

      <div className="mt-3">
        <ColorField label="Warna teks" value={typeof obj.fill === "string" ? obj.fill : "#000000"} onChange={(v) => set({ fill: v })} />
      </div>

      <div className="mt-3 space-y-3">
        <div>
          <p className="mb-1 text-xs text-muted">Jarak huruf</p>
          <Slider value={obj.charSpacing} min={-100} max={1000} step={10} onChange={(v) => set({ charSpacing: v })} />
        </div>
        <div>
          <p className="mb-1 text-xs text-muted">Jarak baris</p>
          <Slider value={Math.round(obj.lineHeight * 100) / 100} min={0.6} max={3} step={0.05} onChange={(v) => set({ lineHeight: v })} />
        </div>
      </div>
      <p className="mt-3 text-[11px] text-muted">Tip: klik dua kali pada teks di kanvas untuk menaip.</p>
    </Section>
  );
}

// ---------- Bentuk ----------
function ShapeProps({ obj, isGroup, change }: { obj: FabricObject; isGroup: boolean; change: () => void }) {
  const targets = isGroup ? (obj as Group).getObjects() : [obj];
  const first = targets[0];
  const isLine = first.type === "line";
  const fill = typeof first.fill === "string" ? first.fill : "transparent";
  const hasFill = fill !== "transparent" && fill !== "" && !isLine;
  const stroke = typeof first.stroke === "string" ? first.stroke : "#000000";

  const setAll = (props: Record<string, unknown>) => {
    targets.forEach((t) => {
      // Garisan dalam kumpulan guna stroke; bentuk lain guna fill
      if (isGroup && "fill" in props && t.type === "line") t.set({ stroke: props.fill });
      else t.set(props);
    });
    if (isGroup) obj.set("dirty", true);
    change();
  };

  return (
    <Section title={isGroup ? "Warna hiasan" : "Bentuk"}>
      <div className="space-y-3">
        {!isLine && (
          <div>
            <ColorField
              label="Isi"
              value={hasFill ? fill : "#ffffff"}
              empty={!hasFill}
              onChange={(v) => setAll({ fill: v })}
            />
            {!isGroup && (
              <label className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={!hasFill}
                  onChange={(e) => setAll({ fill: e.target.checked ? "transparent" : "#c9a24a" })}
                  className="accent-gold-600"
                />
                Tiada isi (garis luar sahaja)
              </label>
            )}
          </div>
        )}
        {!isGroup && (
          <>
            <ColorField label={isLine ? "Warna garisan" : "Garis luar"} value={stroke} onChange={(v) => setAll({ stroke: v })} />
            <div>
              <p className="mb-1 text-xs text-muted">Ketebalan garis</p>
              <Slider value={obj.strokeWidth} min={0} max={40} onChange={(v) => setAll({ strokeWidth: v })} />
            </div>
          </>
        )}
        {obj instanceof Rect && (
          <div>
            <p className="mb-1 text-xs text-muted">Bucu bulat</p>
            <Slider value={obj.rx} min={0} max={Math.round(Math.min(obj.width, obj.height) / 2)} onChange={(v) => setAll({ rx: v, ry: v })} />
          </div>
        )}
      </div>
    </Section>
  );
}

// ---------- Kawalan kecil ----------
function Tool({
  children,
  label,
  onClick,
  active,
  danger,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`flex items-center justify-center rounded-lg p-2 transition ${
        active
          ? "bg-ink text-white"
          : danger
            ? "text-muted hover:bg-red-50 hover:text-red-600"
            : "text-muted hover:bg-cream hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function SmallBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line px-2 py-2 text-xs font-medium transition hover:border-gold-300"
    >
      {children}
    </button>
  );
}

function NumberField({
  label,
  value,
  onCommit,
  min,
  disabled,
}: {
  label: string;
  value: number;
  onCommit: (v: number) => void;
  min?: number;
  disabled?: boolean;
}) {
  const rounded = String(Math.round(value));
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft);
    if (Number.isFinite(n) && (min === undefined || n >= min)) onCommit(n);
    setDraft(null);
  };
  return (
    <label className={`flex items-center gap-1.5 rounded-lg border border-line px-2 py-1.5 text-sm focus-within:border-gold-400 ${disabled ? "opacity-50" : ""}`}>
      <span className="shrink-0 text-[11px] text-muted">{label}</span>
      <input
        inputMode="numeric"
        value={draft ?? rounded}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="w-full min-w-0 bg-transparent text-right tabular-nums outline-none"
      />
    </label>
  );
}

function Slider({
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 accent-gold-600"
      />
      <span className="w-12 text-right text-xs tabular-nums text-muted">
        {value}
        {suffix}
      </span>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
  empty,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  empty?: boolean;
}) {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : "#000000";
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <p className="text-xs text-muted">{label}</p>
        <label className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] text-muted">{empty ? "tiada" : hex}</span>
          <input type="color" value={hex} onChange={(e) => onChange(e.target.value)} className="size-6 cursor-pointer rounded border-0 bg-transparent p-0" />
        </label>
      </div>
      <div className="grid grid-cols-9 gap-1">
        {SWATCHES.map((s) => (
          <button
            key={s}
            type="button"
            title={s}
            onClick={() => onChange(s)}
            className={`aspect-square rounded-md ring-1 ring-black/10 transition hover:scale-110 ${
              !empty && s.toLowerCase() === hex.toLowerCase() ? "ring-2 ring-gold-500 ring-offset-1" : ""
            }`}
            style={{ background: s }}
          />
        ))}
      </div>
    </div>
  );
}

// ---------- Butang ----------
function ButtonProps({ obj, change, fonts, isCover }: { obj: Group; change: () => void; fonts: EditorFont[]; isCover: boolean }) {
  const { label } = buttonParts(obj);
  const meta = parseButton(obj.get("btn"))!;
  const [text, setText] = useState(label.text);
  const [url, setUrl] = useState(meta.url ?? "");
  const urlBad = meta.action === "url" && url.trim() !== "" && !safeUrl(url);

  const relayout = () => {
    layoutButton(obj);
    change();
  };
  const setMeta = (patch: Record<string, unknown>) => {
    obj.set("btn", { ...meta, ...patch });
    change();
  };

  return (
    <Section title="Butang">
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs text-muted">Teks butang</span>
          <input
            id="btn-text"
            value={text}
            maxLength={40}
            onChange={(e) => {
              setText(e.target.value);
              label.set("text", e.target.value || " ");
              relayout();
            }}
            className="w-full rounded-lg border border-line px-2.5 py-2 text-sm outline-none focus:border-gold-400"
          />
        </label>
        <div>
          <span className="mb-1 block text-xs text-muted">Gaya</span>
          <div className="grid grid-cols-4 gap-1">
            {BUTTON_STYLES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  applyButtonStyle(obj, { style: b.id });
                  change();
                }}
                className={`rounded-lg border px-1 py-1.5 text-[11px] ${meta.style === b.id ? "border-gold-400 bg-gold-50 font-semibold" : "border-line hover:border-gold-300"}`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
        <ColorField
          label="Warna butang"
          value={meta.color}
          onChange={(v) => {
            applyButtonStyle(obj, { color: v });
            change();
          }}
        />
        <ColorField
          label="Warna teks"
          value={typeof label.fill === "string" ? label.fill : "#ffffff"}
          onChange={(v) => {
            label.set("fill", v);
            obj.set("dirty", true);
            change();
          }}
        />
        <label className="block">
          <span className="mb-1 block text-xs text-muted">Font</span>
          <select
            value={label.fontFamily as string}
            onChange={(e) => {
              label.set("fontFamily", e.target.value);
              relayout();
            }}
            className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus:border-gold-400"
          >
            {fonts.map((f) => (
              <option key={f.family} value={f.family}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span className="mb-1 block text-xs text-muted">Saiz teks</span>
          <Slider value={Math.round(label.fontSize)} min={16} max={120} onChange={(v) => { label.set("fontSize", v); relayout(); }} />
        </div>
        <div>
          <span className="mb-1 block text-xs text-muted">Ruang dalam</span>
          <Slider value={meta.padX} min={16} max={200} onChange={(v) => { obj.set("btn", { ...meta, padX: v, padY: Math.round(v * 0.47) }); relayout(); }} />
        </div>
        {isCover ? (
          <p className="rounded-xl bg-cream p-3 text-[11px] leading-relaxed text-muted">
            Di halaman sampul, butang ini membuka kad (tetamu juga boleh tekan di mana-mana pada sampul).
          </p>
        ) : (
          <>
            <label className="block">
              <span className="mb-1 block text-xs text-muted">Bila ditekan</span>
              <select
                value={meta.action}
                onChange={(e) => setMeta({ action: e.target.value as ButtonAction })}
                aria-label="Tindakan butang"
                className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm outline-none focus:border-gold-400"
              >
                {BUTTON_ACTIONS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>
            {meta.action === "url" && (
              <label className="block">
                <span className="mb-1 block text-xs text-muted">Pautan</span>
                <input
                  value={url}
                  placeholder="https://..."
                  onChange={(e) => {
                    setUrl(e.target.value);
                    const ok = safeUrl(e.target.value);
                    setMeta({ url: ok ?? undefined });
                  }}
                  className={`w-full rounded-lg border px-2.5 py-2 text-sm outline-none ${urlBad ? "border-red-300 focus:border-red-400" : "border-line focus:border-gold-400"}`}
                />
                {urlBad && <span className="mt-1 block text-[11px] text-red-600">Pautan mesti bermula dengan https://</span>}
              </label>
            )}
            {meta.action !== "none" && (
              <p className="text-[11px] leading-snug text-muted">Butang hanya berfungsi jika maklumat berkaitan ada dalam kad (cth: lokasi, nombor telefon).</p>
            )}
          </>
        )}
      </div>
    </Section>
  );
}
