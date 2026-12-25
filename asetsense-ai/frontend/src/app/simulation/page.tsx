"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  LineChart,
  Line,
} from "recharts";
import { apiFetch } from "@/lib/api";

interface SimData {
  meta: {
    total_labs: number;
    total_assets: number;
    weekly_sessions: number;
    duration_weeks: number;
    procurement_requested: number;
    procurement_prevented: number;
    procurement_approved: number;
  };
  util_by_lab: { lab: string; manual: number; static: number; agent: number }[];
  idle_trend: { week: string; manual: number; static: number; agent: number }[];
  comparison_table: {
    metric: string;
    manual: string;
    static: string;
    agent: string;
    improvement: string;
  }[];
}

export default function SimulationPage() {
  const [data, setData] = useState<SimData | null>(null);

  useEffect(() => {
    apiFetch<SimData>("/api/agents/simulation-14-weeks").then(setData);
  }, []);

  if (!data) {
    return <p className="text-sm text-slate-500">Memuat hasil simulasi 14 minggu...</p>;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Evaluasi Simulasi Operasional 14 Minggu
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Selaras langsung dengan <strong>Gambar 3</strong> dan <strong>Tabel 3</strong> pada naskah prosiding ({data.meta.total_labs} lab, {data.meta.total_assets} aset BMN, {data.meta.weekly_sessions} sesi/minggu)
        </p>
      </div>

      {/* Charts replicating Fig 3(a) and Fig 3(b) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-3">
            (a) Pemerataan Utilisasi Antar-Unit Kerja BMN (%)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.util_by_lab}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="lab" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine y={80} stroke="#047857" strokeDasharray="4 4" label={{ value: "Target 80%", fontSize: 10, fill: "#047857" }} />
                <Bar dataKey="manual" name="Pencatatan Manual" fill="#8C9AB0" radius={[3, 3, 0, 0]} />
                <Bar dataKey="static" name="Inventaris Statis" fill="#3B82F6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="agent" name="Agen Cerdas (Usulan)" fill="#0D9F6E" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-900 mb-3">
            (b) Tren Penurunan Rasio Aset Idle (14 Minggu)
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.idle_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis domain={[10, 48]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="manual" name="Pencatatan Manual" stroke="#8C9AB0" strokeDasharray="5 5" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="static" name="Inventaris Statis" stroke="#3B82F6" strokeDasharray="3 3" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="agent" name="Agen Cerdas (Usulan)" stroke="#0D9F6E" strokeWidth={2.5} dot={{ r: 3.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Procurement Efficiency Callout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-xs text-slate-500">Usulan Pengadaan Awal Unit TI</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{data.meta.procurement_requested} unit</p>
        </div>
        <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 text-center">
          <p className="text-xs text-emerald-700 font-medium">Dipenuhi via Realokasi (Dicegah)</p>
          <p className="text-2xl font-bold text-emerald-800 mt-1">{data.meta.procurement_prevented} unit</p>
        </div>
        <div className="bg-sky-50 rounded-xl border border-sky-200 p-4 text-center">
          <p className="text-xs text-sky-700 font-medium">Pengadaan Baru BMN yang Benar-Benar Perlu</p>
          <p className="text-2xl font-bold text-sky-800 mt-1">{data.meta.procurement_approved} unit</p>
        </div>
      </div>

      {/* Comparison Table matching Table 3 */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-700 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Metrik Evaluasi Operasional</th>
              <th className="px-4 py-3">Pencatatan Manual</th>
              <th className="px-4 py-3">Inventaris Digital Statis</th>
              <th className="px-4 py-3">Sistem Agen Cerdas (Usulan)</th>
              <th className="px-4 py-3">Peningkatan vs. Manual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.comparison_table.map((row) => (
              <tr key={row.metric} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-900">{row.metric}</td>
                <td className="px-4 py-3 text-slate-600">{row.manual}</td>
                <td className="px-4 py-3 text-slate-600">{row.static}</td>
                <td className="px-4 py-3 font-bold text-emerald-700">{row.agent}</td>
                <td className="px-4 py-3 font-semibold text-sky-700">{row.improvement}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
