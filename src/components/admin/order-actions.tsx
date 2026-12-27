"use client";

import { useState, useTransition } from "react";
import { Ban, CheckCircle2, CheckCheck, RotateCcw } from "lucide-react";
import { Button } from "./card";
import { ErrorNote, Field, inputCls, Modal } from "./modal";
import { cancelOrderAdmin, markOrderPaid, saveOrderNote } from "@/lib/admin-actions";
import { refundOrder } from "@/lib/admin-payment-actions";

type Kind = "paid" | "cancel" | "refund";

// Butang tindakan pesanan (mengikut status) + modal pengesahan
export function OrderActions({ orderId, orderNo, status, amount, hasCard }: { orderId: string; orderNo: string; status: string; amount: string; hasCard: boolean }) {
  const [open, setOpen] = useState<Kind | null>(null);
  const isOpen = status === "pending" || status === "failed";
  return (
    <>
      {isOpen && (
        <Button variant="outline" onClick={() => setOpen("cancel")}>
          <Ban className="size-4" /> Batalkan
        </Button>
      )}
      {status === "paid" && (
        <Button variant="outline" onClick={() => setOpen("refund")} className="text-red-600 hover:border-red-200">
          <RotateCcw className="size-4" /> Pulangkan Wang
        </Button>
      )}
      {isOpen && (
        <Button onClick={() => setOpen("paid")}>
          <CheckCircle2 className="size-4 text-gold-400" /> Tandakan Dibayar
        </Button>
      )}
      {open && <ActionModal kind={open} orderId={orderId} orderNo={orderNo} amount={amount} hasCard={hasCard} onClose={() => setOpen(null)} />}
    </>
  );
}

function ActionModal({ kind, orderId, orderNo, amount, hasCard, onClose }: { kind: Kind; orderId: string; orderNo: string; amount: string; hasCard: boolean; onClose: () => void }) {
  const [ref, setRef] = useState("");
  const [text, setText] = useState("");
  const [unpublish, setUnpublish] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const meta = {
    paid: { title: "Tandakan dibayar", btn: "Sahkan & aktifkan kad", danger: false },
    cancel: { title: "Batalkan pesanan", btn: "Batalkan pesanan", danger: true },
    refund: { title: "Pulangkan wang", btn: "Sahkan pulangan", danger: true },
  }[kind];
  const submit = () =>
    start(async () => {
      setError(null);
      const r =
        kind === "paid"
          ? await markOrderPaid(orderId, { ref, note: text })
          : kind === "cancel"
            ? await cancelOrderAdmin(orderId, text)
            : await refundOrder(orderId, { reason: text, unpublish: hasCard && unpublish });
      if (r.ok) onClose();
      else setError(r.error);
    });
  return (
    <Modal
      title={meta.title}
      subtitle={`${orderNo} · ${amount}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={submit} disabled={pending} className={meta.danger ? "bg-red-600 text-white hover:bg-red-700" : ""}>
            {pending ? "Memproses..." : meta.btn}
          </Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        {kind === "paid" && (
          <>
            <p className="text-sm text-muted">Gunakan bila bayaran diterima di luar sistem (cth: tunai atau pindahan terus). Kad pelanggan diaktifkan serta-merta.</p>
            <Field label="Rujukan bayaran" hint="Cth: no. resit tunai atau rujukan bank">
              <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={60} className={inputCls} autoFocus />
            </Field>
            <Field label="Catatan (pilihan)">
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={300} className={`${inputCls} resize-none`} />
            </Field>
          </>
        )}
        {kind === "cancel" && (
          <>
            <p className="text-sm text-muted">Pesanan ditutup dan pautan kad yang ditempah dilepaskan. Pelanggan perlu membuat pesanan baharu.</p>
            <Field label="Sebab pembatalan" hint="Disimpan dalam nota dalaman">
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={300} className={`${inputCls} resize-none`} placeholder="Contoh: pesanan berganda" autoFocus />
            </Field>
          </>
        )}
        {kind === "refund" && (
          <>
            <p className="text-sm text-muted">
              Pulangan penuh <strong className="text-ink">{amount}</strong>. Sistem hanya merekodkan pulangan: pindahkan wang kepada pelanggan melalui bank atau gerbang pembayaran.
            </p>
            <Field label="Sebab pulangan">
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={300} className={`${inputCls} resize-none`} placeholder="Contoh: majlis dibatalkan" autoFocus />
            </Field>
            {hasCard && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={unpublish} onChange={(e) => setUnpublish(e.target.checked)} className="size-4 accent-red-600" />
                Nyahterbitkan kad pelanggan
              </label>
            )}
          </>
        )}
        {error && <ErrorNote>{error}</ErrorNote>}
      </form>
    </Modal>
  );
}

export function OrderNote({ orderId, initial }: { orderId: string; initial: string }) {
  const [note, setNote] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [okFlash, setOkFlash] = useState(false);
  const [pending, start] = useTransition();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const r = await saveOrderNote(orderId, note);
          if (r.ok) {
            setSaved(note);
            setOkFlash(true);
          } else setError(r.error);
        });
      }}
    >
      <textarea
        aria-label="Nota dalaman"
        rows={4}
        value={note}
        maxLength={2000}
        onChange={(e) => {
          setNote(e.target.value);
          setOkFlash(false);
        }}
        placeholder="Tambah nota untuk pesanan ini..."
        className="w-full resize-none rounded-xl border border-line bg-cream p-3 text-sm outline-none focus:border-gold-400"
      />
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="mt-3 flex items-center justify-end gap-3">
        {okFlash && note === saved && (
          <span className="flex items-center gap-1 text-sm text-emerald-700">
            <CheckCheck className="size-4" /> Disimpan
          </span>
        )}
        <Button type="submit" disabled={pending || note === saved}>
          {pending ? "Menyimpan..." : "Simpan Nota"}
        </Button>
      </div>
    </form>
  );
}
