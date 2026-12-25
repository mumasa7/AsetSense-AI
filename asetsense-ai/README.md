# AsetSense AI — Sistem Manajemen Aset dan BMN Berbasis Agen Cerdas dan Data Science

Implementasi *full-stack* (**Next.js + FastAPI + SQLite/PostgreSQL**) yang selaras dengan naskah prosiding:
**"Sistem Manajemen Aset dan Barang Milik Negara (BMN) Berbasis Agen Cerdas dan Data Science untuk Optimasi Utilisasi Perangkat"**
(*Program Studi Teknik Informatika S2, Universitas Pamulang*).

## Arsitektur 5 Modul Agen (`backend/app/agents/`)

1. **`sensing_agent.py`** — *Agen Pemindai Aset (Agentic Sensing)*: memantau registri BMN, jadwal praktikum, log pemakaian, dan catatan kondisi secara *event-driven*.
2. **`analytics_agent.py`** — *Agen Analitik Utilisasi (Data Science Agent)*: menghitung Indeks Utilisasi $U_{k,t}$ (Persamaan 1), klasifikasi ambang (*Idle* <55%, *Optimal* 55–85%, *Overload* >85%), dan Skor Prioritas $P_{k,t}$ (Persamaan 2).
3. **`orchestrator.py`** — *Orkestrator Sumber Daya*: memilih **Jalur A** ($P_{k,t} \ge 65$ & ada lab *idle* → realokasi) atau **Jalur B** (seluruh lab >80% → pengadaan).
4. **`allocation_agent.py`** — *Agen Penjadwalan & Realokasi*: memasangkan unit portabel *idle* lintas lab dan merespons bentrok jadwal.
5. **`procurement_agent.py`** — *Agen Perencanaan Pengadaan*: menghitung efisiensi belanja BMN berbasis bukti (mis. mencegah 11 dari 15 usulan pengadaan tidak perlu).

## Cara Menjalankan Lokal (Tanpa Docker)

### 1. Backend (FastAPI + SQLite otomatis)
```bash
cd backend
/opt/homebrew/bin/python3.14 -m uvicorn app.main:app --reload --port 8000
```
Dokumentasi API interaktif (Swagger UI): `http://localhost:8000/docs`.
Saat pertama kali dijalankan, database otomatis dibuat dan diisi **4 laboratorium, 160 aset BMN, dan 64 sesi praktikum/minggu**.

### 2. Frontend (Next.js + Tailwind + Recharts)
```bash
cd frontend
npm install
npm run dev
```
Buka browser di `http://localhost:3000`.

## Menjalankan dengan Docker Compose (PostgreSQL)
```bash
docker compose up -d
```

## Fitur Utama
- **Peta Status 4 Lab (`/`)**: KPI *real-time*, kartu utilisasi $U_{k,t}$ & skor prioritas $P_{k,t}$, serta tombol **Jalankan Siklus 5 Agen**.
- **Registri Aset & BMN (`/assets`)**: CRUD 160 aset BMN (Kode BMN, NUP, Tahun, Nilai IDR, Portabilitas, Kondisi) + **Ekspor CSV BMN**.
- **Portal Praktikum (`/schedule`)**: jadwal 64 sesi/minggu, tambah jadwal dengan **deteksi bentrok live**, dan tombol **Simulasi Bentrok Jadwal (Demo Seminar)**.
- **Dasbor Kepala Lab HITL (`/hitl`)**: Setujui / Tunda / Tolak (*Override*) rekomendasi agen beserta **Jejak Audit (*Audit Trail*)** lengkap.
- **Evaluasi 14 Minggu (`/simulation`)**: grafik interaktif *Recharts* yang mereplikasi **Gambar 3(a)**, **Gambar 3(b)**, dan **Tabel 3** pada naskah.
