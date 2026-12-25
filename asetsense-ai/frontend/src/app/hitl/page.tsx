"use client";

import { useEffect, useState } from "react";
import { Check, Clock, XCircle, ShieldCheck, History } from "lucide-react";
import { apiFetch, formatComma, formatIDR } from "@/lib/api";
import StatusBadge from "@/components/StatusBadge";

interface Recommendation {
  rec_id: string;
  week_num: number;
  rec_type: string;
  route_path: string;
  source_lab_name: string | null;
  target_lab_name: string;
  category: string;
  units_count: number;
  util_before_target: number;
  util_before_source: number | null;
  priority_score: number;
  rationale: string;
  estimated_saving_idr: number;
  hitl_status: string;
  head_lab_notes: string;
  created_at: string;
  decided_at: string | null;
}

interface AuditEntry {
  audit_id: number;
  event_type: string;
  actor: string;
  entity_id: string;
  summary: string;
  details: string;
  created_at: string;
}

export default function HitlPage() {
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [audits, setAudits] = useState<AuditEntry[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    const [r, a] = await Promise.all([
      apiFetch<Recommendation[]>("/api/hitl/recommendations"),
      apiFetch<AuditEntry[]>("/api/hitl/audit-trail?limit=25"),
    ]);
    setRecs(r);
    setAudits(a);
  }

  useEffect(() => {
    load();
  }, []);

  async function decide(recId: string, action: "APPROVED" | "DEFERRED" | "REJECTED") {
    const res = await apiFetch<{ moved_assets: string[] }>(
      `/api/hitl/recommendations/${recId}/decide`,
      {
        method: "POST",
        body: JSON.stringify({
          action,
          head_lab_notes: notes[recId] || "",
          actor: "Pengelola BMN",
        }),
      }
    );
    setToast(
      action === "APPROVED"
        ? `Rekomendasi ${recId} DISETUJUI. ${res.moved_assets.length} unit BMN berhasil direalokasi & dicatat di Audit Trail.`
        : `Rekomendasi ${recId} ditandai ${action} dan dicatat di Audit Trail.`
    );
    load();
  }

  const totalSaving = recs
    .filter((r) => r.hitl_status === "APPROVED")
    .reduce((acc, r) => acc + r.estimated_saving_idr, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Dasbor Pengelola BMN (Human-in-the-Loop)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Verifikasi, penundaan, atau <em>override</em> atas rekomendasi realokasi &amp; pengadaan BMN dengan jejak audit transparan
          </p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2 text-right">
          <p className="text-[11px] font-medium text-emerald-700">
            Estimasi Efisiensi BMN Disetujui
          </p>
          <p className="text-lg font-bold text-emerald-800">{formatIDR(totalSaving)}</p>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-sm flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Recommendations queue */}
      <div className="space-y-4">
        <h3 className="font-bold text-slate-800">
          Antrean Rekomendasi Agen ({recs.filter((r) => r.hitl_status === "PENDING").length} menunggu persetujuan)
        </h3>
        {recs.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            Belum ada rekomendasi. Jalankan <strong>Siklus 5 Agen</strong> di halaman Peta Status atau picu{" "}
            <strong>Simulasi Bentrok</strong> di Portal Pemakaian BMN.
          </div>
        ) : (
          recs.map((r) => (
            <div
              key={r.rec_id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-slate-500">{r.rec_id}</span>
                    <StatusBadge status={r.hitl_status} />
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {r.route_path}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {r.rec_type}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mt-1.5">
                    {r.source_lab_name ? `${r.source_lab_name} → ` : ""}
                    {r.target_lab_name} ({r.units_count} unit {r.category})
                  </h4>
                </div>
                <div className="text-right text-xs">
                  <div className="font-bold text-rose-600">
                    Skor Prioritas P = {formatComma(r.priority_score)}
                  </div>
                  <div className="text-slate-500">
                    Est. penghematan: {formatIDR(r.estimated_saving_idr)}
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                {r.rationale}
              </p>

              {r.hitl_status === "PENDING" ? (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    value={notes[r.rec_id] || ""}
                    onChange={(e) => setNotes({ ...notes, [r.rec_id]: e.target.value })}
                    placeholder="Catatan verifikasi / alasan override Pengelola BMN..."
                    className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-2"
                  />
                  <button
                    onClick={() => decide(r.rec_id, "APPROVED")}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700"
                  >
                    <Check className="w-4 h-4" /> Setujui
                  </button>
                  <button
                    onClick={() => decide(r.rec_id, "DEFERRED")}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-200 text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-300"
                  >
                    <Clock className="w-4 h-4" /> Tunda
                  </button>
                  <button
                    onClick={() => decide(r.rec_id, "REJECTED")}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-600 text-white text-sm font-semibold rounded-lg hover:bg-rose-700"
                  >
                    <XCircle className="w-4 h-4" /> Tolak (Override)
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Diputuskan pada {r.decided_at} • Catatan: {r.head_lab_notes || "-"}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Audit Trail */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <History className="w-4 h-4 text-slate-700" />
          <h3 className="font-bold text-slate-900">Jejak Audit (Audit Trail)</h3>
        </div>
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {audits.map((a) => (
            <div key={a.audit_id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-800">
                  [{a.event_type}] {a.summary}
                </span>
                <span className="text-slate-400 whitespace-nowrap">{a.created_at}</span>
              </div>
              <p className="text-slate-600 mt-1">
                Aktor: <strong>{a.actor}</strong> • ID: {a.entity_id || "-"} • {a.details}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
