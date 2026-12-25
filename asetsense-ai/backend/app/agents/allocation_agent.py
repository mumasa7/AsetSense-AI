"""Agen 4a: Agen Penjadwalan & Realokasi (Allocation Agent).

Menyusun pasangan laboratorium sumber (status IDLE dengan unit portabel)
dan laboratorium tujuan (OVERLOAD / P_{k,t} >= 65) serta saran resolusi bentrok jadwal.
"""
import uuid
from datetime import datetime
from typing import Dict, Any, List


def plan_reallocations(
    analytics: Dict[str, Any],
    target_lab: Dict[str, Any],
    idle_candidates: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    recs: List[Dict[str, Any]] = []
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    # Pick best idle donor lab with portable active units
    donors = sorted(
        [c for c in idle_candidates if c["portable_active"] >= 2 and c["lab_id"] != target_lab["lab_id"]],
        key=lambda x: x["utilization_pct"],
    )
    if not donors:
        # Fallback: suggest schedule slot shift (GESER_SLOT)
        recs.append({
            "rec_id": f"REC-{uuid.uuid4().hex[:6].upper()}",
            "week_num": analytics["week_num"],
            "rec_type": "GESER_SLOT",
            "route_path": "JALUR_A_REALOKASI",
            "source_lab_id": None,
            "target_lab_id": target_lab["lab_id"],
            "category": "Laptop Operasional",
            "units_count": 0,
            "util_before_target": target_lab["utilization_pct"],
            "util_before_source": None,
            "priority_score": target_lab["priority_score"],
            "rationale": (
                f"Tidak tersedia unit portabel idle di lab lain; direkomendasikan menggeser "
                f"1–2 sesi kegiatan operasional {target_lab['short_name']} ke slot waktu non-puncak."
            ),
            "estimated_saving_idr": 0,
            "hitl_status": "PENDING",
            "head_lab_notes": "",
            "created_at": now,
            "decided_at": None,
        })
        return recs

    donor = donors[0]
    # Compute balanced unit transfer count (typically 3–6 portable units per recommendation)
    gap_target = max(target_lab["utilization_pct"] - 80.0, 2.0)
    est_units = max(2, min(donor["portable_active"] - 2, round(gap_target / 2.2) + 2, 6))
    saving_idr = est_units * 14000000  # Estimasi penghematan belanja unit baru BMN (~Rp 14 jt/unit)

    recs.append({
        "rec_id": f"REC-{uuid.uuid4().hex[:6].upper()}",
        "week_num": analytics["week_num"],
        "rec_type": "REALOKASI",
        "route_path": "JALUR_A_REALOKASI",
        "source_lab_id": donor["lab_id"],
        "target_lab_id": target_lab["lab_id"],
        "category": "Laptop Operasional",
        "units_count": est_units,
        "util_before_target": target_lab["utilization_pct"],
        "util_before_source": donor["utilization_pct"],
        "priority_score": target_lab["priority_score"],
        "rationale": (
            f"Jalur A aktif (P={target_lab['priority_score']} ≥ 65). Realokasi sementara {est_units} unit "
            f"portabel (Laptop Praktikum) dari {donor['short_name']} (utilisasi {donor['utilization_pct']}%, IDLE) "
            f"ke {target_lab['short_name']} (utilisasi {target_lab['utilization_pct']}%, OVERLOAD) "
            f"untuk menyeimbangkan beban mendekati target optimal 80%."
        ),
        "estimated_saving_idr": saving_idr,
        "hitl_status": "PENDING",
        "head_lab_notes": "",
        "created_at": now,
        "decided_at": None,
    })
    return recs
