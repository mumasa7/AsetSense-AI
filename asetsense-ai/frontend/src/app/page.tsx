"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play, RefreshCw, AlertTriangle, CheckCircle2, Activity, ArrowRight } from "lucide-react";
import { apiFetch, formatComma } from "@/lib/api";
import StatusBadge from "@/components/StatusBadge";

interface LabMetric {
  lab_id: string;
  lab_name: string;
  short_name: string;
  building_floor: string;
  total_assets: number;
  active_assets: number;
  portable_active: number;
  service_assets: number;
  broken_assets: number;
  utilization_pct: number;
  status: string;
  priority_score: number;
  conflict_count: number;
  session_count: number;
}

interface DashboardResp {
  week_num: number;
  decision_log: string[];
  analytics: {
    labs: LabMetric[];
    summary: {
      mean_utilization_pct: number;
      std_dev_pct: number;
      idle_ratio_pct: number;
      total_assets: number;
      total_active: number;
      total_portable_active: number;
      overload_labs: number;
      idle_labs: number;
      optimal_labs: number;
      total_conflicts: number;
    };
  };
}

export default function HomePage() {
  const [data, setData] = useState<DashboardResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const resp = await apiFetch<DashboardResp>("/api/agents/dashboard?week_num=1");
      setData(resp);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal terhubung ke backend FastAPI");
    } finally {
      setLoading(false);
    }
  }

  async function runCycle() {
    setRunning(true);
    setNotice(null);
    try {
      const resp = await apiFetch<DashboardResp & { generated_recommendations: unknown[] }>(
        "/api/agents/run-cycle?week_num=1",
        { method: "POST" }
      );
      setData(resp);
      setNotice(
        `Siklus 5 agen selesai: ${resp.generated_recommendations.length} rekomendasi baru dikirim ke antrean Dasbor Pengelola BMN (HITL).`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal menjalankan siklus agen");
    } finally {
      setRunning(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Peta Status 4 Unit BMNoratorium &amp; Aset BMN
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Pemantauan waktu nyata berbasis <em>Agentic Sensing</em> tanpa sensor IoT tambahan
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Segarkan
          </button>
          <button
            onClick={runCycle}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 shadow-sm disabled:opacity-60"
          >
            <Play className="w-4 h-4" />
            {running ? "Menjalankan Agen..." : "Jalankan Siklus 5 Agen"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Backend belum merespons ({error})</p>
            <p className="text-xs mt-1">
              Pastikan server FastAPI aktif di <code>http://localhost:8000</code>.
            </p>
          </div>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{notice}</span>
          </div>
          <Link href="/hitl" className="font-semibold underline whitespace-nowrap inline-flex items-center gap-1">
            Tinjau HITL <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {data && (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Rata-Rata Utilisasi (U<sub>k,t</sub>)
              </p>
              <p className="text-3xl font-bold text-slate-900 mt-1">
                {formatComma(data.analytics.summary.mean_utilization_pct)}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Target optimal: 80,0% (rentang 55%–85%)
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Standar Deviasi Antar-Unit
              </p>
              <p className="text-3xl font-bold text-slate-900 mt-1">
                {formatComma(data.analytics.summary.std_dev_pct)}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Makin rendah = beban makin merata
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Rasio Perangkat Idle
              </p>
              <p className="text-3xl font-bold text-amber-600 mt-1">
                {formatComma(data.analytics.summary.idle_ratio_pct)}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {data.analytics.summary.idle_labs} unit idle • {data.analytics.summary.overload_labs} unit overload
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                Total Aset BMN Aktif
              </p>
              <p className="text-3xl font-bold text-sky-700 mt-1">
                {data.analytics.summary.total_active}
                <span className="text-lg font-medium text-slate-400">
                  {" "}/ {data.analytics.summary.total_assets}
                </span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {data.analytics.summary.total_portable_active} unit portabel siap realokasi
              </p>
            </div>
          </div>

          {/* 4 Lab Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {data.analytics.labs.map((lab) => {
              const barColor =
                lab.status === "OVERLOAD"
                  ? "bg-rose-500"
                  : lab.status === "IDLE"
                  ? "bg-amber-500"
                  : "bg-emerald-500";
              return (
                <div
                  key={lab.lab_id}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-400">
                        {lab.lab_id} • {lab.building_floor}
                      </p>
                      <h3 className="text-lg font-bold text-slate-900">{lab.lab_name}</h3>
                    </div>
                    <StatusBadge status={lab.status} />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium mb-1.5">
                      <span className="text-slate-600">
                        Indeks Utilisasi (U<sub>k,t</sub>)
                      </span>
                      <span className="font-bold text-slate-900">
                        {formatComma(lab.utilization_pct)}%
                      </span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden relative">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${Math.min(100, lab.utilization_pct)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                      <span>0%</span>
                      <span>Idle &lt;55%</span>
                      <span>Target 80%</span>
                      <span>Overload &gt;85%</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                    <div className="bg-slate-50 rounded-lg py-2 px-1">
                      <p className="text-[11px] text-slate-500">Skor Prioritas</p>
                      <p className={`text-sm font-bold ${lab.priority_score >= 65 ? "text-rose-600" : "text-slate-800"}`}>
                        P = {formatComma(lab.priority_score)}
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-lg py-2 px-1">
                      <p className="text-[11px] text-slate-500">Unit Aktif / Total</p>
                      <p className="text-sm font-bold text-slate-800">
                        {lab.active_assets} / {lab.total_assets}
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-lg py-2 px-1">
                      <p className="text-[11px] text-slate-500">Portabel / Sesi</p>
                      <p className="text-sm font-bold text-slate-800">
                        {lab.portable_active} / {lab.session_count}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Orchestrator Decision Log */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-4 h-4 text-sky-700" />
              <h3 className="font-bold text-slate-900">
                Log Keputusan Orkestrator Sumber Daya (Jalur A / Jalur B)
              </h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {data.decision_log.map((msg, i) => (
                <li
                  key={i}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs"
                >
                  {msg}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
