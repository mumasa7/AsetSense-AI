"use client";

import { useEffect, useState } from "react";
import { Download, Plus, Search, Trash2, X } from "lucide-react";
import { API_BASE, apiFetch, formatIDR } from "@/lib/api";
import StatusBadge from "@/components/StatusBadge";

interface Asset {
  asset_id: string;
  bmn_code: string;
  nup: number;
  asset_name: string;
  category: string;
  lab_id: string;
  lab_name: string;
  acquisition_year: number;
  unit_value_idr: number;
  is_portable: number;
  condition_status: string;
  notes: string;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [labFilter, setLabFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    bmn_code: "3.10.01.02.002",
    asset_name: "",
    category: "Laptop Operasional",
    lab_id: "LAB-KOMP",
    acquisition_year: 2025,
    unit_value_idr: 14500000,
    is_portable: true,
    condition_status: "AKTIF",
    notes: "",
  });

  async function load() {
    const q = new URLSearchParams();
    if (labFilter) q.set("lab_id", labFilter);
    if (statusFilter) q.set("condition_status", statusFilter);
    if (search) q.set("search", search);
    const data = await apiFetch<Asset[]>(`/api/assets?${q.toString()}`);
    setAssets(data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labFilter, statusFilter]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await apiFetch("/api/assets", { method: "POST", body: JSON.stringify(form) });
    setShowAdd(false);
    setForm({ ...form, asset_name: "", notes: "" });
    load();
  }

  async function updateStatus(assetId: string, condition_status: string) {
    await apiFetch(`/api/assets/${assetId}`, {
      method: "PATCH",
      body: JSON.stringify({ condition_status }),
    });
    load();
  }

  async function removeAsset(assetId: string) {
    await apiFetch(`/api/assets/${assetId}`, { method: "DELETE" });
    load();
  }

  const totalValue = assets.reduce((acc, a) => acc + a.unit_value_idr, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Registri Aset &amp; Barang Milik Negara (BMN)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {assets.length} unit tercatat • Total nilai perolehan:{" "}
            <strong className="text-slate-800">{formatIDR(totalValue)}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`${API_BASE}/api/assets/export-csv${labFilter ? `?lab_id=${labFilter}` : ""}`}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-700"
          >
            <Download className="w-4 h-4" />
            Ekspor CSV BMN
          </a>
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-sky-700 text-white rounded-lg hover:bg-sky-800 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tambah Aset BMN
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder="Cari ID, Kode BMN, nama perangkat..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <select
          value={labFilter}
          onChange={(e) => setLabFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">Semua Unit Kerja BMN</option>
          <option value="LAB-KOMP">Unit TI</option>
          <option value="LAB-JAR">Unit Administrasi</option>
          <option value="LAB-ELK">Unit Operasional</option>
          <option value="LAB-MM">Unit Multimedia</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
        >
          <option value="">Semua Kondisi</option>
          <option value="AKTIF">AKTIF</option>
          <option value="SERVIS">SERVIS</option>
          <option value="RUSAK">RUSAK</option>
        </select>
        <button
          onClick={load}
          className="px-3 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800"
        >
          Terapkan
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">ID / Kode BMN</th>
              <th className="px-4 py-3">Nama Perangkat</th>
              <th className="px-4 py-3">Unit Kerja BMN</th>
              <th className="px-4 py-3">Tahun / Nilai</th>
              <th className="px-4 py-3">Portabel</th>
              <th className="px-4 py-3">Kondisi</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {assets.map((a) => (
              <tr key={a.asset_id} className="hover:bg-slate-50">
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="font-semibold text-slate-900">{a.asset_id}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {a.bmn_code} (NUP {a.nup})
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-800">{a.asset_name}</div>
                  <div className="text-xs text-slate-500">{a.category}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-slate-700">{a.lab_name}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="text-slate-800 font-medium">{formatIDR(a.unit_value_idr)}</div>
                  <div className="text-xs text-slate-500">TA {a.acquisition_year}</div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      a.is_portable ? "bg-sky-50 text-sky-700" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {a.is_portable ? "Portabel" : "Tetap"}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.condition_status} />
                    <select
                      aria-label="Ubah kondisi"
                      value={a.condition_status}
                      onChange={(e) => updateStatus(a.asset_id, e.target.value)}
                      className="text-xs border border-slate-200 rounded px-1 py-0.5 bg-white"
                    >
                      <option value="AKTIF">AKTIF</option>
                      <option value="SERVIS">SERVIS</option>
                      <option value="RUSAK">RUSAK</option>
                    </select>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => removeAsset(a.asset_id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                    title="Hapus aset"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">Registrasi Aset BMN Baru</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-slate-600 font-medium">Kode BMN</span>
                  <input
                    required
                    value={form.bmn_code}
                    onChange={(e) => setForm({ ...form, bmn_code: e.target.value })}
                    className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="text-slate-600 font-medium">Unit Kerja BMN</span>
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
              </div>
              <label className="block">
                <span className="text-slate-600 font-medium">Nama Perangkat</span>
                <input
                  required
                  value={form.asset_name}
                  onChange={(e) => setForm({ ...form, asset_name: e.target.value })}
                  placeholder="mis. Laptop Operasional AI #23"
                  className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-slate-600 font-medium">Kategori</span>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </label>
                <label className="block">
                  <span className="text-slate-600 font-medium">Nilai Satuan (IDR)</span>
                  <input
                    type="number"
                    required
                    value={form.unit_value_idr}
                    onChange={(e) => setForm({ ...form, unit_value_idr: Number(e.target.value) })}
                    className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={form.is_portable}
                  onChange={(e) => setForm({ ...form, is_portable: e.target.checked })}
                />
                <span className="text-slate-700">Perangkat portabel (dapat direalokasi antar-unit)</span>
              </label>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-700 text-white font-semibold rounded-lg hover:bg-sky-800"
                >
                  Simpan Aset BMN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
