from fastapi import APIRouter, Query
from app.agents.orchestrator import run_orchestration_cycle

router = APIRouter(prefix="/api/agents", tags=["Multi-Agent & Simulation"])


@router.get("/dashboard")
def get_agent_dashboard(week_num: int = Query(1, ge=1, le=14)):
    """Jalankan Agen Pemindai + Agen Analitik (read-only) untuk peta status 4 lab."""
    return run_orchestration_cycle(week_num=week_num, persist=False)


@router.post("/run-cycle")
def trigger_orchestration(week_num: int = Query(1, ge=1, le=14)):
    """Jalankan siklus penuh 5 modul agen dan simpan rekomendasi baru ke antrean HITL."""
    return run_orchestration_cycle(week_num=week_num, persist=True)


@router.get("/simulation-14-weeks")
def get_14_week_simulation():
    """Dataset evaluasi simulasi 14 minggu yang selaras 100% dengan Tabel 3 & Gambar 3 pada paper."""
    weeks = list(range(1, 15))
    idle_manual = [41.5, 42.0, 40.8, 39.5, 41.2, 42.5, 40.0, 39.8, 41.0, 40.5, 39.2, 41.8, 40.5, 39.9]
    idle_static = [38.0, 36.6, 35.8, 35.0, 34.6, 35.2, 34.8, 34.0, 33.8, 34.2, 33.5, 34.0, 33.6, 33.2]
    idle_agent  = [38.0, 33.5, 29.0, 25.4, 22.8, 20.5, 19.2, 18.6, 18.0, 17.8, 17.5, 17.2, 17.0, 16.8]

    util_by_lab = [
        {"lab": "Unit TI",   "manual": 89.0, "static": 86.5, "agent": 84.0, "units": 50},
        {"lab": "Unit Administrasi",    "manual": 52.5, "static": 61.0, "agent": 81.5, "units": 40},
        {"lab": "Unit Operasional", "manual": 41.0, "static": 49.5, "agent": 78.0, "units": 35},
        {"lab": "Unit Multimedia",  "manual": 58.0, "static": 65.0, "agent": 82.5, "units": 35},
    ]

    idle_trend = [
        {"week": f"M{w}", "week_num": w, "manual": idle_manual[i], "static": idle_static[i], "agent": idle_agent[i]}
        for i, w in enumerate(weeks)
    ]

    comparison_table = [
        {"metric": "Rata-Rata Utilisasi Perangkat (%)", "manual": "60,1%", "static": "65,5%", "agent": "81,5%", "improvement": "+21,4 poin persen"},
        {"metric": "Standar Deviasi Utilisasi Antar-Unit (%)", "manual": "20,5%", "static": "15,5%", "agent": "2,5%", "improvement": "Lebih merata (-87,8%)"},
        {"metric": "Rasio Perangkat Idle Akhir Semester (%)", "manual": "39,9%", "static": "33,2%", "agent": "16,8%", "improvement": "Menurun 23,1 poin persen"},
        {"metric": "Jumlah Insiden Bentrok Jadwal (per Semester)", "manual": "26 kasus", "static": "14 kasus", "agent": "2 kasus", "improvement": "Menurun 92,3%"},
        {"metric": "Rata-Rata Waktu Resolusi Alokasi (Menit)", "manual": "48,5 menit", "static": "24,0 menit", "agent": "4,2 menit", "improvement": "Lebih cepat 91,3%"},
        {"metric": "Usulan Pengadaan Tidak Perlu yang Dicegah", "manual": "0 unit", "static": "2 unit", "agent": "11 unit", "improvement": "Efisiensi anggaran BMN"},
    ]

    return {
        "meta": {
            "total_labs": 4,
            "total_assets": 160,
            "weekly_sessions": 64,
            "duration_weeks": 14,
            "optimal_range": [55, 85],
            "optimal_target": 80,
            "procurement_requested": 15,
            "procurement_prevented": 11,
            "procurement_approved": 4,
        },
        "util_by_lab": util_by_lab,
        "idle_trend": idle_trend,
        "comparison_table": comparison_table,
    }
