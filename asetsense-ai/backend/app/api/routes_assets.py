import csv
import io
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from app.core.database import get_conn
from app.schemas.models import AssetCreate, AssetUpdate

router = APIRouter(prefix="/api/assets", tags=["Assets & BMN"])


@router.get("/labs")
def list_labs():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM laboratories ORDER BY lab_id").fetchall()
        return [dict(r) for r in rows]


@router.get("")
def list_assets(
    lab_id: Optional[str] = Query(None),
    condition_status: Optional[str] = Query(None),
    is_portable: Optional[int] = Query(None),
    search: Optional[str] = Query(None),
):
    query = """
        SELECT a.*, l.short_name AS lab_name
        FROM assets a
        JOIN laboratories l ON a.lab_id = l.lab_id
        WHERE 1=1
    """
    params = []
    if lab_id:
        query += " AND a.lab_id = ?"
        params.append(lab_id)
    if condition_status:
        query += " AND a.condition_status = ?"
        params.append(condition_status)
    if is_portable is not None:
        query += " AND a.is_portable = ?"
        params.append(is_portable)
    if search:
        like = f"%{search}%"
        query += " AND (a.asset_id LIKE ? OR a.bmn_code LIKE ? OR a.asset_name LIKE ? OR a.category LIKE ?)"
        params.extend([like, like, like, like])
    query += " ORDER BY a.asset_id"
    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]


@router.get("/export-csv")
def export_assets_csv(lab_id: Optional[str] = Query(None)):
    query = """
        SELECT a.asset_id, a.bmn_code, a.nup, a.asset_name, a.category,
               l.short_name AS lab_name, a.acquisition_year, a.unit_value_idr,
               CASE WHEN a.is_portable = 1 THEN 'Ya' ELSE 'Tidak (Tetap)' END AS portabel,
               a.condition_status, a.notes, a.updated_at
        FROM assets a
        JOIN laboratories l ON a.lab_id = l.lab_id
    """
    params = []
    if lab_id:
        query += " WHERE a.lab_id = ?"
        params.append(lab_id)
    query += " ORDER BY a.bmn_code, a.nup"

    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "ID Aset", "Kode BMN", "NUP", "Nama Perangkat", "Kategori",
        "Laboratorium", "Tahun Perolehan", "Nilai Satuan (IDR)",
        "Portabel", "Kondisi", "Catatan", "Diperbarui"
    ])
    for r in rows:
        writer.writerow(list(r))
    buf.seek(0)
    filename = f"inventaris_bmn_{lab_id or 'semua_lab'}.csv"
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("", status_code=201)
def create_asset(payload: AssetCreate):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_conn() as conn:
        lab = conn.execute("SELECT lab_id FROM laboratories WHERE lab_id = ?", (payload.lab_id,)).fetchone()
        if not lab:
            raise HTTPException(status_code=404, detail="Laboratorium tidak ditemukan")

        seq = conn.execute("SELECT COUNT(*) FROM assets").fetchone()[0] + 1
        asset_id = f"AST-{seq:03d}"
        while conn.execute("SELECT 1 FROM assets WHERE asset_id = ?", (asset_id,)).fetchone():
            seq += 1
            asset_id = f"AST-{seq:03d}"

        nup = payload.nup
        if nup is None:
            max_nup = conn.execute(
                "SELECT COALESCE(MAX(nup), 0) FROM assets WHERE bmn_code = ?", (payload.bmn_code,)
            ).fetchone()[0]
            nup = max_nup + 1

        conn.execute(
            """INSERT INTO assets
               (asset_id, bmn_code, nup, asset_name, category, lab_id, acquisition_year,
                unit_value_idr, is_portable, condition_status, notes, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                asset_id, payload.bmn_code, nup, payload.asset_name, payload.category,
                payload.lab_id, payload.acquisition_year, payload.unit_value_idr,
                1 if payload.is_portable else 0, payload.condition_status, payload.notes, now,
            ),
        )
        conn.execute(
            """INSERT INTO audit_trail (event_type, actor, entity_id, summary, details, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                "BMN_CREATED", "Teknisi Lab", asset_id,
                f"Registrasi aset BMN baru {asset_id} ({payload.bmn_code} NUP {nup})",
                f"{payload.asset_name} ditempatkan di {payload.lab_id}.",
                now,
            ),
        )
        row = conn.execute(
            "SELECT a.*, l.short_name AS lab_name FROM assets a JOIN laboratories l ON a.lab_id = l.lab_id WHERE a.asset_id = ?",
            (asset_id,),
        ).fetchone()
        return dict(row)


@router.patch("/{asset_id}")
def update_asset(asset_id: str, payload: AssetUpdate):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_conn() as conn:
        existing = conn.execute("SELECT * FROM assets WHERE asset_id = ?", (asset_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Aset BMN tidak ditemukan")

        fields = []
        vals = []
        for col in ("asset_name", "lab_id", "condition_status", "notes"):
            v = getattr(payload, col)
            if v is not None:
                fields.append(f"{col} = ?")
                vals.append(v)
        if payload.is_portable is not None:
            fields.append("is_portable = ?")
            vals.append(1 if payload.is_portable else 0)

        if fields:
            fields.append("updated_at = ?")
            vals.append(now)
            vals.append(asset_id)
            conn.execute(f"UPDATE assets SET {', '.join(fields)} WHERE asset_id = ?", vals)
            conn.execute(
                """INSERT INTO audit_trail (event_type, actor, entity_id, summary, details, created_at)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (
                    "BMN_UPDATED", "Teknisi Lab", asset_id,
                    f"Pembaruan status/lokasi aset BMN {asset_id}",
                    f"Payload: {payload.model_dump(exclude_none=True)}",
                    now,
                ),
            )
        row = conn.execute(
            "SELECT a.*, l.short_name AS lab_name FROM assets a JOIN laboratories l ON a.lab_id = l.lab_id WHERE a.asset_id = ?",
            (asset_id,),
        ).fetchone()
        return dict(row)


@router.delete("/{asset_id}")
def delete_asset(asset_id: str):
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with get_conn() as conn:
        existing = conn.execute("SELECT asset_name FROM assets WHERE asset_id = ?", (asset_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Aset BMN tidak ditemukan")
        conn.execute("DELETE FROM assets WHERE asset_id = ?", (asset_id,))
        conn.execute(
            """INSERT INTO audit_trail (event_type, actor, entity_id, summary, details, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            ("BMN_DELETED", "Admin BMN", asset_id, f"Penghapusan aset BMN {asset_id}", existing["asset_name"], now),
        )
        return {"deleted": asset_id}
