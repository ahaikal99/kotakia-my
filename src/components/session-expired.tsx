import { Clock } from "lucide-react";
import { IDLE_MINUTES } from "@/lib/session-config";

const label = IDLE_MINUTES % 60 === 0 ? `${IDLE_MINUTES / 60} jam` : `${IDLE_MINUTES} minit`;

// Dipaparkan di borang log masuk selepas log keluar automatik (?tamat=1)
export function ExpiredNotice() {
  return (
    <p role="status" className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
      <Clock className="mt-0.5 size-4 shrink-0" />
      <span>Sesi anda telah tamat kerana tiada aktiviti selama {label}. Sila log masuk semula.</span>
    </p>
  );
}
