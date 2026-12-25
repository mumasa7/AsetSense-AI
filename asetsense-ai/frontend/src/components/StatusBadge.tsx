export default function StatusBadge({ status }: { status: string }) {
  const s = status.toUpperCase();
  const styles: Record<string, string> = {
    OVERLOAD: "bg-rose-100 text-rose-800 border-rose-200",
    OPTIMAL: "bg-emerald-100 text-emerald-800 border-emerald-200",
    IDLE: "bg-amber-100 text-amber-800 border-amber-200",
    AKTIF: "bg-emerald-100 text-emerald-800 border-emerald-200",
    SERVIS: "bg-amber-100 text-amber-800 border-amber-200",
    RUSAK: "bg-rose-100 text-rose-800 border-rose-200",
    TERJADWAL: "bg-sky-100 text-sky-800 border-sky-200",
    BENTROK: "bg-rose-100 text-rose-800 border-rose-200",
    TERSELESAIKAN: "bg-emerald-100 text-emerald-800 border-emerald-200",
    PENDING: "bg-amber-100 text-amber-800 border-amber-200",
    APPROVED: "bg-emerald-100 text-emerald-800 border-emerald-200",
    DEFERRED: "bg-slate-200 text-slate-700 border-slate-300",
    REJECTED: "bg-rose-100 text-rose-800 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
        styles[s] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {s}
    </span>
  );
}
