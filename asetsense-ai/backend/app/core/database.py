import sqlite3
import random
from contextlib import contextmanager
from datetime import datetime
from app.core.config import SQLITE_DB_PATH, OPERATIONAL_HOURS_PER_WEEK


@contextmanager
def get_conn():
    conn = sqlite3.connect(SQLITE_DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with get_conn() as conn:
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS laboratories (
                lab_id TEXT PRIMARY KEY,
                lab_name TEXT NOT NULL,
                short_name TEXT NOT NULL,
                building_floor TEXT NOT NULL,
                capacity INTEGER NOT NULL,
                operational_hours_per_week REAL NOT NULL DEFAULT 40.0,
                baseline_manual_util REAL NOT NULL,
                baseline_static_util REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS assets (
                asset_id TEXT PRIMARY KEY,
                bmn_code TEXT NOT NULL,
                nup INTEGER NOT NULL,
                asset_name TEXT NOT NULL,
                category TEXT NOT NULL,
                lab_id TEXT NOT NULL,
                acquisition_year INTEGER NOT NULL,
                unit_value_idr INTEGER NOT NULL,
                is_portable INTEGER NOT NULL DEFAULT 1,
                condition_status TEXT NOT NULL DEFAULT 'AKTIF'
                    CHECK (condition_status IN ('AKTIF', 'SERVIS', 'RUSAK')),
                notes TEXT DEFAULT '',
                updated_at TEXT NOT NULL,
                FOREIGN KEY (lab_id) REFERENCES laboratories(lab_id)
            );

            CREATE TABLE IF NOT EXISTS practicum_schedules (
                schedule_id TEXT PRIMARY KEY,
                lab_id TEXT NOT NULL,
                course_name TEXT NOT NULL,
                lecturer TEXT NOT NULL,
                day_of_week TEXT NOT NULL,
                time_slot TEXT NOT NULL,
                duration_hours REAL NOT NULL,
                participants INTEGER NOT NULL,
                units_required INTEGER NOT NULL,
                category_required TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'TERJADWAL'
                    CHECK (status IN ('TERJADWAL', 'BENTROK', 'TERSELESAIKAN')),
                created_at TEXT NOT NULL,
                FOREIGN KEY (lab_id) REFERENCES laboratories(lab_id)
            );

            CREATE TABLE IF NOT EXISTS usage_logs (
                log_id INTEGER PRIMARY KEY AUTOINCREMENT,
                asset_id TEXT,
                lab_id TEXT NOT NULL,
                schedule_id TEXT,
                week_num INTEGER NOT NULL,
                actual_hours_used REAL NOT NULL,
                conflict_flag INTEGER NOT NULL DEFAULT 0,
                recorded_at TEXT NOT NULL,
                FOREIGN KEY (lab_id) REFERENCES laboratories(lab_id)
            );

            CREATE TABLE IF NOT EXISTS agent_recommendations (
                rec_id TEXT PRIMARY KEY,
                week_num INTEGER NOT NULL,
                rec_type TEXT NOT NULL
                    CHECK (rec_type IN ('REALOKASI', 'PENGADAAN', 'GESER_SLOT')),
                route_path TEXT NOT NULL,
                source_lab_id TEXT,
                target_lab_id TEXT NOT NULL,
                category TEXT NOT NULL,
                units_count INTEGER NOT NULL,
                util_before_target REAL NOT NULL,
                util_before_source REAL,
                priority_score REAL NOT NULL,
                rationale TEXT NOT NULL,
                estimated_saving_idr INTEGER NOT NULL DEFAULT 0,
                hitl_status TEXT NOT NULL DEFAULT 'PENDING'
                    CHECK (hitl_status IN ('PENDING', 'APPROVED', 'DEFERRED', 'REJECTED')),
                head_lab_notes TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                decided_at TEXT
            );

            CREATE TABLE IF NOT EXISTS audit_trail (
                audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                actor TEXT NOT NULL,
                entity_id TEXT,
                summary TEXT NOT NULL,
                details TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );
            """
        )


def _now_iso() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def seed_db_if_empty():
    init_db()
    with get_conn() as conn:
        count = conn.execute("SELECT COUNT(*) FROM laboratories").fetchone()[0]
        if count > 0:
            return

        now = _now_iso()
        # 4 laboratories matching the paper (total 160 active assets, 64 sessions/week)
        labs = [
            ("LAB-KOMP", "Unit Teknologi Informasi", "Unit TI", "Gd. Utama Lt. 3", 50, OPERATIONAL_HOURS_PER_WEEK, 89.0, 86.5),
            ("LAB-JAR",  "Unit Administrasi",        "Unit Administrasi", "Gd. Utama Lt. 2", 40, OPERATIONAL_HOURS_PER_WEEK, 52.5, 61.0),
            ("LAB-ELK",  "Unit Operasional",         "Unit Operasional",  "Gd. Layanan Lt. 1", 35, OPERATIONAL_HOURS_PER_WEEK, 41.0, 49.5),
            ("LAB-MM",   "Unit Multimedia",          "Unit Multimedia",   "Gd. Utama Lt. 5", 35, OPERATIONAL_HOURS_PER_WEEK, 58.0, 65.0),
        ]
        conn.executemany(
            """INSERT INTO laboratories
               (lab_id, lab_name, short_name, building_floor, capacity, operational_hours_per_week, baseline_manual_util, baseline_static_util)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            labs,
        )

        # Seed 160 BMN assets (50 + 40 + 35 + 35)
        asset_blueprints = {
            "LAB-KOMP": [
                ("Workstation Kerja", "3.10.01.02.001", "Workstation Core i7", 28, 0, 16500000),
                ("Laptop Operasional",      "3.10.01.02.002", "Laptop Dev i7 16GB",  22, 1, 14500000),
            ],
            "LAB-JAR": [
                ("Perangkat Jaringan",  "3.10.01.02.011", "Managed Switch/Router", 16, 0, 12000000),
                ("Laptop Operasional",      "3.10.01.02.002", "Laptop NetLab 16GB",    14, 1, 13800000),
                ("Perangkat Uji TI","3.10.01.02.014", "Cable Tester & AP Kit", 10, 1, 4500000),
            ],
            "LAB-ELK": [
                ("Alat Ukur & Diagnostik",     "3.08.01.01.005", "Digital Oscilloscope",  12, 0, 9500000),
                ("Laptop Operasional",      "3.10.01.02.002", "Laptop Embedded Kit",   13, 1, 13200000),
                ("Perangkat Pendukung Lapangan",    "3.08.01.01.012", "Arduino & IoT Trainer", 10, 1, 3200000),
            ],
            "LAB-MM": [
                ("Workstation Grafis",    "3.10.01.02.001", "PC Render RTX 4060",    15, 0, 21000000),
                ("Laptop Operasional",      "3.10.01.02.002", "Laptop Multimedia RTX", 12, 1, 17500000),
                ("Kamera & Audio Kit",    "3.06.01.01.008", "Mirrorless Studio Kit",  8, 1, 15000000),
            ],
        }

        nup_counter = {}
        asset_seq = 1
        assets_rows = []
        years = [2021, 2022, 2023, 2024, 2025]
        for lab_id, specs in asset_blueprints.items():
            for cat, bmn_code, base_name, qty, is_portable, val in specs:
                for i in range(qty):
                    nup_counter[bmn_code] = nup_counter.get(bmn_code, 0) + 1
                    asset_id = f"AST-{asset_seq:03d}"
                    # Keep ~96% active, a few in SERVIS to demonstrate N_aktif calculation realistically
                    status = "AKTIF"
                    notes = ""
                    if asset_id in ("AST-014", "AST-067", "AST-112"):
                        status = "SERVIS"
                        notes = "Kalibrasi/servis berkala terjadwal"
                    elif asset_id in ("AST-149",):
                        status = "RUSAK"
                        notes = "Menunggu penggantian komponen daya"
                    acq_year = years[(asset_seq + i) % len(years)]
                    assets_rows.append((
                        asset_id, bmn_code, nup_counter[bmn_code],
                        f"{base_name} #{i+1:02d}", cat, lab_id, acq_year,
                        val, is_portable, status, notes, now
                    ))
                    asset_seq += 1

        conn.executemany(
            """INSERT INTO assets
               (asset_id, bmn_code, nup, asset_name, category, lab_id, acquisition_year, unit_value_idr, is_portable, condition_status, notes, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            assets_rows,
        )

        # Seed 64 weekly practicum sessions (16 per lab)
        courses = {
            "LAB-KOMP": ["Layanan Sistem TI", "Pengolahan Data", "Analitik & Pelaporan", "Pengembangan Aplikasi"],
            "LAB-JAR":  ["Layanan Persuratan", "Pengarsipan Digital", "Administrasi Kepegawaian", "Tata Usaha Umum"],
            "LAB-ELK":  ["Operasional Lapangan", "Monitoring Aset", "Pemeliharaan Rutin", "Inspeksi Teknis"],
            "LAB-MM":   ["Publikasi Digital", "Desain Konten", "Produksi Dokumentasi", "Layanan Informasi"],
        }
        lecturers = [
            "Rahmat Hidayat, M.Kom.", "Nadilla Oktaviani, M.Kom.",
            "Muh. Masri Sari, M.Kom.", "Andy Hardjono, M.T.",
            "Naila Chairiana, M.Kom.", "Dr. Hendra Pratama",
        ]
        days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"]
        slots = ["08:00–10:00", "10:15–12:15", "13:00–15:00", "15:15–17:15"]

        sched_rows = []
        s_idx = 1
        for lab_id, c_list in courses.items():
            for i in range(16):
                day = days[i % len(days)]
                slot = slots[(i // len(days)) % len(slots)]
                course = c_list[i % len(c_list)]
                lecturer = lecturers[(s_idx + i) % len(lecturers)]
                if lab_id == "LAB-KOMP":
                    units_req = 42 if i % 3 != 0 else 48
                    dur = 2.5
                elif lab_id == "LAB-JAR":
                    units_req = 20 if i % 2 == 0 else 24
                    dur = 2.0
                elif lab_id == "LAB-ELK":
                    units_req = 14 if i % 2 == 0 else 16
                    dur = 2.0
                else:
                    units_req = 20 if i % 2 == 0 else 22
                    dur = 2.0
                sched_rows.append((
                    f"SCH-{s_idx:03d}", lab_id, f"{course} ({chr(65 + i % 4)})",
                    lecturer, day, slot, dur, units_req, units_req,
                    "Laptop Operasional", "TERJADWAL", now
                ))
                s_idx += 1

        conn.executemany(
            """INSERT INTO practicum_schedules
               (schedule_id, lab_id, course_name, lecturer, day_of_week, time_slot, duration_hours, participants, units_required, category_required, status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            sched_rows,
        )

        # Seed Week 1 usage logs matching initial imbalance (89.0%, 52.5%, 41.0%, 58.0%)
        # Using N_aktif per lab:
        active_counts = {
            r["lab_id"]: r["cnt"]
            for r in conn.execute(
                "SELECT lab_id, COUNT(*) AS cnt FROM assets WHERE condition_status = 'AKTIF' GROUP BY lab_id"
            ).fetchall()
        }
        initial_utils = {
            "LAB-KOMP": 89.0,
            "LAB-JAR":  52.5,
            "LAB-ELK":  41.0,
            "LAB-MM":   58.0,
        }
        log_rows = []
        for lab_id, target_u in initial_utils.items():
            n_akt = active_counts[lab_id]
            total_hours = round((target_u / 100.0) * n_akt * OPERATIONAL_HOURS_PER_WEEK, 2)
            # Flag realistic conflicts in overloaded Lab Komputasi
            c_flag = 1 if lab_id == "LAB-KOMP" else 0
            log_rows.append((None, lab_id, None, 1, total_hours, c_flag, now))

        conn.executemany(
            """INSERT INTO usage_logs (asset_id, lab_id, schedule_id, week_num, actual_hours_used, conflict_flag, recorded_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            log_rows,
        )

        # Initial audit trail entry
        conn.execute(
            """INSERT INTO audit_trail (event_type, actor, entity_id, summary, details, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                "SYSTEM_INIT", "System", "ASETSENSE-BMN",
                "Inisialisasi dataset 4 unit kerja BMN & 160 aset BMN selesai",
                "Unit TI (50), Unit Administrasi (40), Unit Operasional (35), Unit Multimedia (35), 64 sesi/minggu.",
                now,
            ),
        )
