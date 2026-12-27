// Label paparan transaksi bayaran (dikongsi server & klien)
export const PAY_STATUS = {
  pending: { label: "Dalam proses", tone: "amber" },
  success: { label: "Berjaya", tone: "green" },
  failed: { label: "Gagal", tone: "red" },
  cancelled: { label: "Dibatalkan", tone: "stone" },
} as const;

export const PAY_KIND = { charge: "Bayaran", refund: "Pulangan" } as const;

export const PAY_METHOD: Record<string, string> = {
  fpx: "FPX",
  kad: "Kad debit / kredit",
  ewallet: "e-Dompet",
  bank: "Pindahan bank",
  manual: "Manual (pentadbir)",
};

export const PAY_PROVIDER: Record<string, string> = {
  dummy: "Simulasi",
  manual: "Manual",
  toyyibpay: "ToyyibPay",
  billplz: "Billplz",
};

export const methodLabel = (m: string | null) => (m ? (PAY_METHOD[m] ?? m) : "-");
export const providerLabel = (p: string | null) => (p ? (PAY_PROVIDER[p] ?? p) : "-");

// Sama seperti fmtRM2 di packages.ts, tetapi selamat untuk komponen klien
export const rm2 = (cents: number) => `RM ${(cents / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
