"""Agen 1: Agen Pemindai Aset (Agentic Sensing Agent).

Memantau 4 sumber data operasional ringan (registri BMN, jadwal praktikum,
log peminjaman, dan catatan kondisi) secara event-driven tanpa sensor IoT tambahan.
"""
from typing import Dict, List, Any
from app.core.database import get_conn


def scan_operational_state(week_num: int = 1) -> Dict[str, Any]:
    with get_conn() as conn:
        labs = conn.execute("SELECT * FROM laboratories ORDER BY lab_id").fetchall()
        lab_signals: List[Dict[str, Any]] = []
        schedule_conflicts: List[Dict[str, Any]] = []

        for lab in labs:
            lid = lab["lab_id"]
            total_assets = conn.execute(
                "SELECT COUNT(*) FROM assets WHERE lab_id = ?", (lid,)
            ).fetchone()[0]
            active_assets = conn.execute(
                "SELECT COUNT(*) FROM assets WHERE lab_id = ? AND condition_status = 'AKTIF'", (lid,)
            ).fetchone()[0]
            portable_active = conn.execute(
                "SELECT COUNT(*) FROM assets WHERE lab_id = ? AND condition_status = 'AKTIF' AND is_portable = 1",
                (lid,),
            ).fetchone()[0]
            service_assets = conn.execute(
                "SELECT COUNT(*) FROM assets WHERE lab_id = ? AND condition_status = 'SERVIS'", (lid,)
            ).fetchone()[0]
            broken_assets = conn.execute(
                "SELECT COUNT(*) FROM assets WHERE lab_id = ? AND condition_status = 'RUSAK'", (lid,)
            ).fetchone()[0]

            # Latest usage log for this week (fallback to max available week <= week_num)
            row_log = conn.execute(
                """SELECT SUM(actual_hours_used) AS hrs, SUM(conflict_flag) AS conflicts
                   FROM usage_logs WHERE lab_id = ? AND week_num = ?""",
                (lid, week_num),
            ).fetchone()
            actual_hours = float(row_log["hrs"] or 0.0)
            conflict_logs = int(row_log["conflicts"] or 0)

            # Check schedules for potential shortage/time collision
            scheds = conn.execute(
                "SELECT * FROM practicum_schedules WHERE lab_id = ?", (lid,)
            ).fetchall()
            slot_map: Dict[tuple, List[Any]] = {}
            shortage_count = 0
            for s in scheds:
                key = (s["day_of_week"], s["time_slot"])
                slot_map.setdefault(key, []).append(s)
                if s["units_required"] > active_assets or s["status"] == "BENTROK":
                    shortage_count += 1
                    schedule_conflicts.append({
                        "schedule_id": s["schedule_id"],
                        "lab_id": lid,
                        "lab_name": lab["short_name"],
                        "course_name": s["course_name"],
                        "day_of_week": s["day_of_week"],
                        "time_slot": s["time_slot"],
                        "units_required": s["units_required"],
                        "active_assets": active_assets,
                        "reason": (
                            f"Kebutuhan {s['units_required']} unit melebihi unit aktif ({active_assets})"
                            if s["units_required"] > active_assets
                            else "Tandai bentrok jadwal lintas sesi"
                        ),
                    })

            # Detect overlapping sessions in same lab + day + time slot
            overlap_count = 0
            for key, items in slot_map.items():
                if len(items) > 1:
                    overlap_count += len(items) - 1
                    for dup in items[1:]:
                        schedule_conflicts.append({
                            "schedule_id": dup["schedule_id"],
                            "lab_id": lid,
                            "lab_name": lab["short_name"],
                            "course_name": dup["course_name"],
                            "day_of_week": dup["day_of_week"],
                            "time_slot": dup["time_slot"],
                            "units_required": dup["units_required"],
                            "active_assets": active_assets,
                            "reason": f"Bentrok ruang/slot dengan {items[0]['course_name']} pada {key[0]} {key[1]}",
                        })

            availability_pct = (active_assets / total_assets * 100.0) if total_assets else 0.0
            total_conflicts = conflict_logs + shortage_count + overlap_count

            lab_signals.append({
                "lab_id": lid,
                "lab_name": lab["lab_name"],
                "short_name": lab["short_name"],
                "building_floor": lab["building_floor"],
                "operational_hours": float(lab["operational_hours_per_week"]),
                "total_assets": total_assets,
                "active_assets": active_assets,
                "portable_active": portable_active,
                "service_assets": service_assets,
                "broken_assets": broken_assets,
                "availability_pct": round(availability_pct, 1),
                "actual_hours_used": round(actual_hours, 2),
                "session_count": len(scheds),
                "conflict_count": total_conflicts,
                "shortage_count": shortage_count,
                "overlap_count": overlap_count,
            })

        return {
            "week_num": week_num,
            "lab_signals": lab_signals,
            "schedule_conflicts": schedule_conflicts,
            "total_conflicts_detected": len(schedule_conflicts),
        }
