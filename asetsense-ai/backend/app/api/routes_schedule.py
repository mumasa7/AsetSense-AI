import uuid
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.core.database import get_conn
from app.schemas.models import ScheduleCreate
from app.agents.orchestrator import run_orchestration_cycle

router = APIRouter(prefix="/api/schedules", tags=["Schedules & Conflict Sensing"])


@router.get("")
def list_schedules(lab_id: Optional[str] = Query(None), status: Optional[str] = Query(None)):
    query = """
        SELECT s.*, l.short_name AS lab_name
        FROM practicum_schedules s
        JOIN laboratories l ON s.lab_id = l.lab_id
        WHERE 1=1
    """
    params = []
    if lab_id:
        query += " AND s.lab_id = ?"
        params.append(lab_id)
    if status:
        query += " AND s.status = ?"
        params.append(status)
    query += " ORDER BY s.day_of_week, s.time_slot, s.schedule_id"
    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]


@router.post("", status_code=201)
def create_schedule(payload: ScheduleCreate):
    """Tambah jadwal praktikum & otomatis jalankan Agentic Sensing untuk deteksi bentrok live."""
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    schedule_id = f"SCH-{uuid.uuid4().hex[:5].upper()}"
    conflict_reason = None

    with get_conn() as conn:
        active_assets = conn.execute(
            "SELECT COUNT(*) FROM assets WHERE lab_id = ? AND condition_status = 'AKTIF'",
            (payload.lab_id,),
        ).fetchone()[0]
        overlap = conn.execute(
            """SELECT course_name FROM practicum_schedules
               WHERE lab_id = ? AND day_of_week = ? AND time_slot = ? LIMIT 1""",
            (payload.lab_id, payload.day_of_week, payload.time_slot),
        ).fetchone()

        status = "TERJADWAL"
        if payload.units_required > active_assets:
            status = "BENTROK"
            conflict_reason = f"Kebutuhan {payload.units_required} unit melebihi unit aktif ({active_assets})."
        elif overlap:
            status = "BENTROK"
            conflict_reason = f"Tumpang tindih slot dengan '{overlap['course_name']}'."

        conn.execute(
            """INSERT INTO practicum_schedules
               (schedule_id, lab_id, course_name, lecturer, day_of_week, time_slot,
                duration_hours, participants, units_required, category_required, status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                schedule_id, payload.lab_id, payload.course_name, payload.lecturer,
                payload.day_of_week, payload.time_slot, payload.duration_hours,
                payload.participants, payload.units_required, payload.category_required,
                status, now,
            ),
        )
        if status == "BENTROK":
            conn.execute(
                """INSERT INTO usage_logs (asset_id, lab_id, schedule_id, week_num, actual_hours_used, conflict_flag, recorded_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (None, payload.lab_id, schedule_id, 1, payload.duration_hours * payload.units_required, 1, now),
            )
            conn.execute(
                """INSERT INTO audit_trail (event_type, actor, entity_id, summary, details, created_at)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    "CONFLICT_DETECTED", "Agentic Sensing Agent", schedule_id,
                    f"Deteksi dini bentrok pada {payload.lab_id} ({payload.course_name})",
                    conflict_reason or "",
                    now,
                ),
            )

    # Trigger orchestrator automatically on event
    orch_result = run_orchestration_cycle(week_num=1, persist=(status == "BENTROK"))
    return {
        "schedule_id": schedule_id,
        "status": status,
        "conflict_detected": status == "BENTROK",
        "conflict_reason": conflict_reason,
        "orchestrator_triggered": status == "BENTROK",
        "generated_recommendations": orch_result["generated_recommendations"] if status == "BENTROK" else [],
    }


@router.post("/simulate-conflict")
def simulate_conflict():
    """Skenario demo cepat: picu bentrok mendadak di Unit Teknologi Informasi."""
    payload = ScheduleCreate(
        lab_id="LAB-KOMP",
        course_name="Kegiatan Analitik Data BMN (Sesi Tambahan)",
        lecturer="Rahmat Hidayat, M.Kom.",
        day_of_week="Selasa",
        time_slot="10:15–12:15",
        duration_hours=2.0,
        participants=54,
        units_required=54,
        category_required="Laptop Operasional",
    )
    return create_schedule(payload)


@router.delete("/{schedule_id}")
def delete_schedule(schedule_id: str):
    with get_conn() as conn:
        existing = conn.execute("SELECT 1 FROM practicum_schedules WHERE schedule_id = ?", (schedule_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Jadwal tidak ditemukan")
        conn.execute("DELETE FROM practicum_schedules WHERE schedule_id = ?", (schedule_id,))
        return {"deleted": schedule_id}
