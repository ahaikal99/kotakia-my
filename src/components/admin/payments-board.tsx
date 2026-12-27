"use client";

import { useState, useTransition } from "react";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, ChevronRight, Clock, Landmark, Mail, Phone, Undo2, XCircle } from "lucide-react";
import { Button, Pill, SearchBox, selectCls } from "./card";
import { ErrorNote, Field, inputCls, Modal } from "./modal";
import { confirmBankPayment, refundOrder, rejectBankPayment } from "@/lib/admin-payment-actions";
import type { AwaitingRow, PaymentRow } from "@/lib/admin-payments";
import { fmtDateTime } from "@/lib/format";
import { methodLabel, PAY_KIND, PAY_METHOD, PAY_STATUS, providerLabel, rm2 } from "@/lib/payment-labels";

// Tarikh (YYYY-MM-DD) mengikut waktu Malaysia, untuk penapis julat tarikh
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit" });
const dayOf = (d: Date | string) => dayKey.format(new Date(d));

const ORDER_LABEL: Record<string, string> = {
  pending: "Menunggu bayaran",
  paid: "Dibayar",
  failed: "Bayaran gagal",
  refunded: "Dipulangkan",
  cancelled: "Dibatalkan",
};

function Amount({ r }: { r: Pick<PaymentRow, "kind" | "amountCents" | "status"> }) {
  const refund = r.kind === "refund";
  return (
    <span className={`font-semibold tabular-nums ${r.status !== "success" ? "text-muted" : refund ? "text-red-600" : ""}`}>
      {refund ? "−" : ""}
      {rm2(r.amountCents)}
    </span>
  );
}

// ---------- Senarai transaksi ----------
export function TransactionsTable({ rows }: { rows: PaymentRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState("all");
  const [method, setMethod] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [shown, setShown] = useState(50);
  const [openId, setOpenId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (status !== "all" && r.status !== status) return false;
    if (kind !== "all" && r.kind !== kind) return false;
    if (method !== "all" && r.method !== method) return false;
    const d = dayOf(r.completedAt ?? r.createdAt);
    if (from && d < from) return false;
    if (to && d > to) return false;
    return !q || [r.orderNo, r.ref, r.customerName, r.customerEmail, r.cardTitle].some((v) => v?.toLowerCase().includes(q));
  });
  const net = filtered.reduce((a, r) => (r.status !== "success" ? a : a + (r.kind === "refund" ? -r.amountCents : r.amountCents)), 0);
  const selected = rows.find((r) => r.id === openId) ?? null;
  const reset = () => {
    setQuery("");
    setStatus("all");
    setKind("all");
    setMethod("all");
    setFrom("");
    setTo("");
  };
  const filtering = q || status !== "all" || kind !== "all" || method !== "all" || from || to;

  return (
    <div className="rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
        <SearchBox value={query} onChange={(v) => { setQuery(v); setShown(50); }} placeholder="Cari no. pesanan, rujukan, pelanggan..." />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
          <option value="all">Semua status</option>
          {Object.entries(PAY_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <select aria-label="Jenis" value={kind} onChange={(e) => setKind(e.target.value)} className={selectCls}>
          <option value="all">Semua jenis</option>
          <option value="charge">Bayaran</option>
          <option value="refund">Pulangan</option>
        </select>
        <select aria-label="Kaedah" value={method} onChange={(e) => setMethod(e.target.value)} className={selectCls}>
          <option value="all">Semua kaedah</option>
          {Object.entries(PAY_METHOD).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <div className="flex items-center gap-1.5 text-sm text-muted">
          <input type="date" aria-label="Dari tarikh" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={selectCls} />
          <span>hingga</span>
          <input type="date" aria-label="Hingga tarikh" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={selectCls} />
        </div>
        {filtering && (
          <Button variant="ghost" onClick={reset}>
            Set semula
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm text-muted">
        <span>{filtered.length.toLocaleString("ms-MY")} transaksi</span>
        <span>
          Bersih (berjaya): <strong className="text-ink tabular-nums">{net < 0 ? "−" : ""}{rm2(Math.abs(net))}</strong>
        </span>
      </div>

      {filtered.length === 0 ? (
        <p className="px-5 pb-12 pt-6 text-center text-sm text-muted">{rows.length ? "Tiada transaksi sepadan dengan penapis." : "Belum ada transaksi. Transaksi muncul di sini bila pelanggan mula membayar."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-y border-line bg-cream/60 text-left text-xs uppercase tracking-wider text-muted">
                <th className="px-5 py-3 font-medium">Tarikh</th>
                <th className="px-3 py-3 font-medium">Transaksi</th>
                <th className="px-3 py-3 font-medium">Pelanggan</th>
                <th className="px-3 py-3 font-medium">Kaedah</th>
                <th className="px-3 py-3 text-right font-medium">Amaun</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, shown).map((r) => (
                <tr key={r.id} onClick={() => setOpenId(r.id)} className="cursor-pointer border-b border-line last:border-0 hover:bg-cream/50">
                  <td className="whitespace-nowrap px-5 py-3 text-muted">{fmtDateTime(r.completedAt ?? r.createdAt)}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      {r.kind === "refund" ? <ArrowUpRight className="size-4 shrink-0 text-red-500" /> : <ArrowDownLeft className="size-4 shrink-0 text-emerald-600" />}
                      <div className="min-w-0">
                        <p className="font-mono text-xs">{r.orderNo}</p>
                        <p className="truncate text-xs text-muted">{PAY_KIND[r.kind]}{r.ref ? ` · ${r.ref}` : ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-56 px-3 py-3">
                    <p className="truncate font-medium">{r.customerName}</p>
                    <p className="truncate text-xs text-muted">{r.customerEmail}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {methodLabel(r.method)}
                    {r.provider === "dummy" && <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">SIMULASI</span>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right"><Amount r={r} /></td>
                  <td className="px-3 py-3"><Pill tone={PAY_STATUS[r.status].tone}>{PAY_STATUS[r.status].label}</Pill></td>
                  <td className="pr-4 text-muted"><ChevronRight className="size-4" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {filtered.length > shown && (
        <div className="border-t border-line p-4 text-center">
          <Button variant="outline" onClick={() => setShown((n) => n + 50)}>
            Papar lagi ({(filtered.length - shown).toLocaleString("ms-MY")} lagi)
          </Button>
        </div>
      )}

      {selected && <PaymentModal row={selected} history={rows.filter((r) => r.orderId === selected.orderId)} onClose={() => setOpenId(null)} />}
    </div>
  );
}

// ---------- Butiran transaksi + pulangan ----------
function PaymentModal({ row, history, onClose }: { row: PaymentRow; history: PaymentRow[]; onClose: () => void }) {
  const [refunding, setRefunding] = useState(false);
  const canRefund = row.orderStatus === "paid";

  return (
    <Modal title={`${PAY_KIND[row.kind]} ${row.orderNo ?? ""}`} subtitle={fmtDateTime(row.completedAt ?? row.createdAt) ?? undefined} onClose={onClose} width="max-w-2xl">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream p-4">
          <div>
            <p className="text-xs text-muted">Amaun</p>
            <p className="font-serif text-3xl font-semibold"><Amount r={row} /></p>
          </div>
          <Pill tone={PAY_STATUS[row.status].tone}>{PAY_STATUS[row.status].label}</Pill>
        </div>

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {[
            ["Pelanggan", `${row.customerName}`],
            ["Emel", row.customerEmail],
            ["Kad", row.cardTitle ?? "-"],
            ["Pakej", row.packageName ?? "-"],
            ["Kaedah", methodLabel(row.method)],
            ["Penyedia", providerLabel(row.provider)],
            ["Rujukan", row.ref ?? "-"],
            ["Status pesanan", ORDER_LABEL[row.orderStatus] ?? row.orderStatus],
            ...(row.actorName ? [["Diproses oleh", row.actorName]] : []),
            ...(row.cardId ? [["Kad pelanggan", row.cardPublished ? "Aktif (diterbitkan)" : "Tidak diterbitkan"]] : []),
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-muted">{k}</dt>
              <dd className="mt-0.5 font-medium break-words">{v}</dd>
            </div>
          ))}
        </dl>
        {row.note && <p className="rounded-xl border border-line px-4 py-3 text-sm"><span className="text-muted">Catatan: </span>{row.note}</p>}

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted">Sejarah pesanan ini</p>
          <ol className="divide-y divide-line rounded-xl border border-line">
            {history.map((h) => (
              <li key={h.id} className={`flex items-center justify-between gap-3 px-4 py-2.5 text-sm ${h.id === row.id ? "bg-gold-50/50" : ""}`}>
                <span className="min-w-0">
                  <span className="font-medium">{PAY_KIND[h.kind]}</span>
                  <span className="text-muted"> · {methodLabel(h.method)} · {fmtDateTime(h.completedAt ?? h.createdAt)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <Amount r={h} />
                  <Pill tone={PAY_STATUS[h.status].tone}>{PAY_STATUS[h.status].label}</Pill>
                </span>
              </li>
            ))}
          </ol>
        </div>

        {canRefund &&
          (refunding ? (
            <RefundForm orderId={row.orderId} amount={rm2(row.amountCents)} hasCard={!!row.cardId} onCancel={() => setRefunding(false)} onDone={onClose} />
          ) : (
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setRefunding(true)} className="text-red-600 hover:border-red-200">
                <Undo2 className="size-4" /> Pulangkan bayaran
              </Button>
            </div>
          ))}
      </div>
    </Modal>
  );
}

function RefundForm({ orderId, amount, hasCard, onCancel, onDone }: { orderId: string; amount: string; hasCard: boolean; onCancel: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [unpublish, setUnpublish] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await refundOrder(orderId, { reason, unpublish: hasCard && unpublish });
          if (r.ok) onDone();
          else setError(r.error);
        });
      }}
      className="space-y-4 rounded-2xl border border-red-200 bg-red-50/40 p-4"
    >
      <p className="text-sm">
        Pulangan penuh <strong>{amount}</strong>. Sistem hanya merekodkan pulangan: pindahkan wang kepada pelanggan melalui bank atau gerbang pembayaran.
      </p>
      <Field label="Sebab pulangan">
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={300} className={`${inputCls} resize-none`} placeholder="Contoh: majlis dibatalkan" />
      </Field>
      {hasCard && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={unpublish} onChange={(e) => setUnpublish(e.target.checked)} className="size-4 accent-red-600" />
          Nyahterbitkan kad pelanggan (tetamu tidak lagi boleh membukanya)
        </label>
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Batal</Button>
        <Button type="submit" disabled={pending} className="bg-red-600 text-white hover:bg-red-700">
          {pending ? "Memproses..." : "Sahkan pulangan"}
        </Button>
      </div>
    </form>
  );
}

// ---------- Pindahan bank menunggu pengesahan ----------
export function AwaitingList({ rows }: { rows: AwaitingRow[] }) {
  const [action, setAction] = useState<{ row: AwaitingRow; type: "confirm" | "reject" } | null>(null);
  if (!rows.length)
    return (
      <div className="rounded-2xl border border-line bg-white px-6 py-16 text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald-500" />
        <p className="mt-3 font-semibold">Tiada pindahan bank menunggu pengesahan</p>
        <p className="mt-1 text-sm text-muted">Pesanan yang dibayar melalui pindahan bank akan muncul di sini.</p>
      </div>
    );
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.orderId} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-700">
            <Landmark className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs text-muted">{r.orderNo}</p>
            <p className="font-semibold">{r.customerName}</p>
            <p className="flex flex-wrap gap-x-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1"><Mail className="size-3" />{r.customerEmail}</span>
              {r.customerPhone && <span className="inline-flex items-center gap-1"><Phone className="size-3" />{r.customerPhone}</span>}
            </p>
            <p className="mt-1 text-xs text-muted">
              {r.cardTitle} · Pakej {r.packageName} · <Clock className="inline size-3" /> {fmtDateTime(r.requestedAt)}
            </p>
          </div>
          <p className="font-serif text-2xl font-semibold tabular-nums">{rm2(r.amountCents)}</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setAction({ row: r, type: "reject" })}>
              <XCircle className="size-4 text-red-500" /> Tolak
            </Button>
            <Button onClick={() => setAction({ row: r, type: "confirm" })}>
              <CheckCircle2 className="size-4 text-gold-400" /> Sahkan diterima
            </Button>
          </div>
        </div>
      ))}
      {action && <BankDecision {...action} onClose={() => setAction(null)} />}
    </div>
  );
}

function BankDecision({ row, type, onClose }: { row: AwaitingRow; type: "confirm" | "reject"; onClose: () => void }) {
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const confirm = type === "confirm";
  const submit = () =>
    start(async () => {
      setError(null);
      const r = confirm ? await confirmBankPayment(row.orderId, { ref, note }) : await rejectBankPayment(row.orderId, note);
      if (r.ok) onClose();
      else setError(r.error);
    });
  return (
    <Modal
      title={confirm ? "Sahkan pindahan diterima" : "Tolak pindahan bank"}
      subtitle={`${row.orderNo} · ${row.customerName} · ${rm2(row.amountCents)}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Batal</Button>
          <Button onClick={submit} disabled={pending} className={confirm ? "" : "bg-red-600 text-white hover:bg-red-700"}>
            {pending ? "Memproses..." : confirm ? "Sahkan & aktifkan kad" : "Tolak bayaran"}
          </Button>
        </>
      }
    >
      <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
        {confirm ? (
          <>
            <p className="text-sm text-muted">
              Semak penyata bank anda dahulu. Pastikan <strong className="text-ink">{rm2(row.amountCents)}</strong> diterima dengan rujukan{" "}
              <strong className="text-ink">{row.orderNo}</strong>. Selepas disahkan, kad pelanggan terus aktif.
            </p>
            <Field label="Rujukan transaksi bank" hint="Seperti tertera dalam penyata bank">
              <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} className={inputCls} placeholder="Contoh: MBB20261227123456" autoFocus />
            </Field>
            <Field label="Catatan (pilihan)">
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} className={`${inputCls} resize-none`} />
            </Field>
          </>
        ) : (
          <>
            <p className="text-sm text-muted">Pesanan ditandakan &ldquo;Bayaran gagal&rdquo;. Pelanggan boleh cuba bayar semula dengan kaedah lain.</p>
            <Field label="Sebab" hint="Dipaparkan dalam rekod transaksi">
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300} className={`${inputCls} resize-none`} placeholder="Contoh: wang tidak diterima selepas 3 hari" autoFocus />
            </Field>
          </>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </form>
    </Modal>
  );
}
