# AsetSense-AI

Sistem Manajemen Aset dan Barang Milik Negara (BMN) berbasis **Agen Cerdas (Multi-Agent System)**, **Data Science**, dan kendali **Human-in-the-Loop (HITL)** untuk optimasi utilisasi perangkat secara berkelanjutan tanpa sensor IoT tambahan.

## Struktur Repositori
- `asetsense-ai/` — Aplikasi *full-stack* (**Next.js 14 + Tailwind + Recharts** & **FastAPI + 5 Modul Agen + SQLite**).
- `Makefile` — Perintah standar native macOS tanpa Docker.

## Menjalankan Aplikasi (macOS Native)
```bash
make setup   # Opsional: install dependency backend (uv) & frontend (npm)
make dev     # Jalankan backend (:8000) + frontend (:3000) paralel (Ctrl+C stop semua)
```
