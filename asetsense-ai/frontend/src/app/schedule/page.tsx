"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Plus, Zap, ArrowRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import StatusBadge from "@/components/StatusBadge";

interface Schedule {
  schedule_id: string;
  lab_id: string;
  lab_name: string;
  course_name: string;
  lecturer: string;
  day_of_week: string;
  time_slot: string;
  duration_hours: number;
  units_required: number;
  status: string;
}

export default function SchedulePage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [labFilter, setLabFilter] = useState("");
  const [alertMsg, setAlertMsg] = useState<{ type: "ok" | "conflict"; text: string } | null>(null);
  const [form, setForm] = useState({
    lab_id: "LAB-KOMP",
    course_name: "",
    lecturer: "Rahmat Hidayat, M.Kom.",
    day_of_week: "Senin",
    time_slot: "08:00–10:00",
    duration_hours: 2.0,
    participants: 32,
    units_required: 32,
    category_required: "Laptop Operasional",
  });

  async function load() {
    const q = labFilter ? `?lab_id=${labFilter}` : "";
    const data = await apiFetch<Schedule[]>(`/api/schedules${q}`);
    setSchedules(data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labFilter]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{
      conflict_detected: boolean;
      conflict_reason: string | null;
      schedule_id: string;
    }>("/api/schedules", { method: "POST", body: JSON.stringify(form) });
    if (res.conflict_detected) {
      setAlertMsg({
        type: "conflict",
        text: `Bentrok terdeteksi pada ${res.schedule_id}: ${res.conflict_reason} Orkestrator telah mengirim rekomendasi ke Dasbor Pengelola BMN (HITL).`,
      });
    } else {
      setAlertMsg({
        type: "ok",
        text: `Jadwal ${res.schedule_id} berhasil ditambahkan tanpa bentrok.`,
      });
    }
    setForm({ ...form, course_name: "" });
    load();
  }

  async function triggerDemoConflict() {
    const res = await apiFetch<{
      conflict_reason: string;
      schedule_id: string;
    }>("/api/schedules/simulate-conflict", { method: "POST" });
    setAlertMsg({
      type: "conflict",
      text: `[DEMO SEMINAR] Konflik mendadak (${res.schedule_id}) terdeteksi: ${res.conflict_reason} Rekomendasi realokasi otomatis telah dikirim ke Dasbor HITL!`,
    });
    load();
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Portal Pemakaian &amp; Operator BMN
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {schedules.length} sesi terjadwal dengan deteksi dini bentrok otomatis oleh <em>Agentic Sensing</em>
          </p>
        </div>
        <button
          onClick={triggerDemoConflict}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 shadow-sm"
        >
          <Zap className="w-4 h-4" />
          Simulasi Bentrok Jadwal (Demo)
        </button>
      </div>

      {alertMsg && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            alertMsg.type === "conflict"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <div className="flex items-start gap-2">
            {alertMsg.type === "conflict" ? (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <span>{alertMsg.text}</span>
          </div>
          {alertMsg.type === "conflict" && (
            <Link href="/hitl" className="font-semibold underline whitespace-nowrap inline-flex items-center gap-1">
              Buka HITL <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      )}

      {/* Quick Add Schedule */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-3 items-end text-sm"
      >
        <label className="md:col-span-2 block">
          <span className="text-xs font-medium text-slate-600">Kegiatan Operasional</span>
          <input
            required
            value={form.course_name}
            onChange={(e) => setForm({ ...form, course_name: e.target.value })}
            placeholder="mis. Machine Learning Lanjut (A)"
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">Unit Kerja BMN</span>
          <select
            value={form.lab_id}
            onChange={(e) => setForm({ ...form, lab_id: e.target.value })}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            <option value="LAB-KOMP">Unit TI</option>
            <option value="LAB-JAR">Unit Administrasi</option>
            <option value="LAB-ELK">Unit Operasional</option>
            <option value="LAB-MM">Unit Multimedia</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">Hari &amp; Slot</span>
          <select
            value={form.day_of_week}
            onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
          >
            <option>Senin</option>
            <option>Selasa</option>
            <option>Rabu</option>
            <option>Kamis</option>
            <option>Jumat</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">Butuh Unit</span>
          <input
            type="number"
            min={1}
            max={100}
            value={form.units_required}
            onChange={(e) =>
              setForm({
                ...form,
                units_required: Number(e.target.value),
                participants: Number(e.target.value),
              })
            }
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
          />
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-sky-700 text-white font-semibold rounded-lg hover:bg-sky-800"
        >
          <Plus className="w-4 h-4" />
          Tambah Jadwal
        </button>
      </form>

      {/* Filter + Table */}
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-slate-800">Daftar Jadwal Pemakaian BMN Mingguan</h3>
        <select
          value={labFilter}
          onChange={(e) => setLabFilter(e.target.value)}
          className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">Semua Unit Kerja BMN</option>
          <option value="LAB-KOMP">Unit TI</option>
          <option value="LAB-JAR">Unit Administrasi</option>
          <option value="LAB-ELK">Unit Operasional</option>
          <option value="LAB-MM">Unit Multimedia</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Mata Kuliah</th>
              <th className="px-4 py-3">Unit Kerja BMN</th>
              <th className="px-4 py-3">Hari &amp; Waktu</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {schedules.map((s) => (
              <tr key={s.schedule_id} className={s.status === "BENTROK" ? "bg-rose-50/60" : "hover:bg-slate-50"}>
                <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{s.schedule_id}</td>
                <td className="px-4 py-2.5">
                  <div className="font-medium text-slate-900">{s.course_name}</div>
                  <div className="text-xs text-slate-500">{s.lecturer}</div>
                </td>
                <td className="px-4 py-2.5 text-slate-700">{s.lab_name}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-slate-700">
                  {s.day_of_week} • {s.time_slot}
                </td>
                <td className="px-4 py-2.5 font-semibold text-slate-800">{s.units_required} unit</td>
                <td className="px-4 py-2.5">
                  <StatusBadge status={s.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
