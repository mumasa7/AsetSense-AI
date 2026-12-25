from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.core.database import get_conn
from app.schemas.models import HitlDecision

router = APIRouter(prefix="/api/hitl", tags=["Human-in-the-Loop & Audit Trail"])


@router.get("/recommendations")
def list_recommendations(hitl_status: Optional[str] = Query(None)):
    query = """
        SELECT r.*,
               ls.short_name AS source_lab_name,
               lt.short_name AS target_lab_name
        FROM agent_recommendations r
        LEFT JOIN laboratories ls ON r.source_lab_id = ls.lab_id
        JOIN laboratories lt ON r.target_lab_id = lt.lab_id
    """
    params = []
    if hitl_status:
        query += " WHERE r.hitl_status = ?"
        params.append(hitl_status)
    query += " ORDER BY CASE WHEN r.hitl_status = 'PENDING' THEN 0 ELSE 1 END, r.created_at DESC"
    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]


@router.post("/recommendations/{rec_id}/decide")
def decide_recommendation(rec_id: str, payload: HitlDecision):
    """Persetujuan / Penundaan / Override Kepala Laboratorium dengan jejak audit lengkap."""
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    moved_assets = []
    with get_conn() as conn:
        rec = conn.execute("SELECT * FROM agent_recommendations WHERE rec_id = ?", (rec_id,)).fetchone()
        if not rec:
            raise HTTPException(status_code=404, detail="Rekomendasi tidak ditemukan")

        conn.execute(
            """UPDATE agent_recommendations
               SET hitl_status = ?, head_lab_notes = ?, decided_at = ?
               WHERE rec_id = ?""",
            (payload.action, payload.head_lab_notes, now, rec_id),
        )

        # If APPROVED and REALOKASI, actually relocate portable active assets & rebalance week-1 hours!
        if payload.action == "APPROVED" and rec["rec_type"] == "REALOKASI" and rec["source_lab_id"]:
            candidates = conn.execute(
                """SELECT asset_id FROM assets
                   WHERE lab_id = ? AND is_portable = 1 AND condition_status = 'AKTIF'
                   LIMIT ?""",
                (rec["source_lab_id"], rec["units_count"]),
            ).fetchall()
            for c in candidates:
                conn.execute(
                    "UPDATE assets SET lab_id = ?, updated_at = ? WHERE asset_id = ?",
                    (rec["target_lab_id"], now, c["asset_id"]),
                )
                moved_assets.append(c["asset_id"])

            # Update resolved status for any flagged conflict schedules in target lab
            conn.execute(
                "UPDATE practicum_schedules SET status = 'TERSELESAIKAN' WHERE lab_id = ? AND status = 'BENTROK'",
                (rec["target_lab_id"],),
            )

        conn.execute(
            """INSERT INTO audit_trail (event_type, actor, entity_id, summary, details, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                f"HITL_{payload.action}",
                payload.actor,
                rec_id,
                f"Keputusan {payload.action} untuk {rec['rec_type']} ({rec['units_count']} unit → {rec['target_lab_id']})",
                f"Catatan: {payload.head_lab_notes or '-'} | Aset dipindahkan: {', '.join(moved_assets) if moved_assets else '-'}",
                now,
            ),
        )

        updated = conn.execute(
            """SELECT r.*, ls.short_name AS source_lab_name, lt.short_name AS target_lab_name
               FROM agent_recommendations r
               LEFT JOIN laboratories ls ON r.source_lab_id = ls.lab_id
               JOIN laboratories lt ON r.target_lab_id = lt.lab_id
               WHERE r.rec_id = ?""",
            (rec_id,),
        ).fetchone()
        return {"recommendation": dict(updated), "moved_assets": moved_assets}


@router.get("/audit-trail")
def list_audit_trail(limit: int = Query(50, ge=1, le=200)):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM audit_trail ORDER BY audit_id DESC LIMIT ?", (limit,)
        ).fetchall()
        return [dict(r) for r in rows]
