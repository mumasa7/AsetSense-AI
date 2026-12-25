"""Agen 3: Orkestrator Sumber Daya (Resource Orchestrator).

Pusat pengambilan keputusan multi-agen:
- Jalur A: P_{k,t} >= 65 DAN ada lab lain berstatus IDLE -> Agen Penjadwalan & Realokasi
- Jalur B: Seluruh lab telah melampaui ambang peringatan 80% -> Agen Perencanaan Pengadaan
"""
from datetime import datetime
from typing import Dict, Any, List
from app.core.config import OPTIMAL_TARGET, PRIORITY_TRIGGER
from app.core.database import get_conn
from app.agents.sensing_agent import scan_operational_state
from app.agents.analytics_agent import compute_analytics
from app.agents.allocation_agent import plan_reallocations
from app.agents.procurement_agent import plan_procurement


def run_orchestration_cycle(week_num: int = 1, persist: bool = True) -> Dict[str, Any]:
    sensing = scan_operational_state(week_num=week_num)
    analytics = compute_analytics(sensing)
    labs = analytics["labs"]

    idle_labs = [l for l in labs if l["status"] == "IDLE" and l["portable_active"] >= 2]
    all_above_80 = all(l["utilization_pct"] > OPTIMAL_TARGET for l in labs)

    generated: List[Dict[str, Any]] = []
    decision_log: List[str] = []

    for lab in labs:
        if lab["priority_score"] >= PRIORITY_TRIGGER or lab["status"] == "OVERLOAD" or lab["conflict_count"] > 0:
            if not all_above_80 and idle_labs:
                decision_log.append(
                    f"[Jalur A] {lab['short_name']} (U={lab['utilization_pct']}%, P={lab['priority_score']}) "
                    f"→ panggil Agen Penjadwalan & Realokasi (tersedia {len(idle_labs)} unit kerja IDLE)."
                )
                generated.extend(plan_reallocations(analytics, lab, idle_labs))
            elif all_above_80:
                decision_log.append(
                    f"[Jalur B] Seluruh unit kerja >80% utilisasi → panggil Agen Perencanaan Pengadaan "
                    f"untuk {lab['short_name']} (U={lab['utilization_pct']}%)."
                )
                generated.extend(plan_procurement(analytics, lab))
            else:
                decision_log.append(
                    f"[Jalur A-Alt] {lab['short_name']} (P={lab['priority_score']}) → "
                    f"sarankan pergeseran slot jadwal (tidak ada unit kerja IDLE berunit portabel)."
                )
                generated.extend(plan_reallocations(analytics, lab, []))

    # Always include an evidence-based procurement advisory record if none generated yet during overload check
    if not decision_log:
        decision_log.append(
            f"Seluruh unit kerja BMN berada pada rentang seimbang (rata-rata U={analytics['summary']['mean_utilization_pct']}%, "
            f"std dev={analytics['summary']['std_dev_pct']}%). Tidak diperlukan intervensi baru."
        )

    if persist and generated:
        now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        with get_conn() as conn:
            for r in generated:
                # Avoid duplicate PENDING recommendation for same target + type + week
                dup = conn.execute(
                    """SELECT COUNT(*) FROM agent_recommendations
                       WHERE target_lab_id = ? AND rec_type = ? AND week_num = ? AND hitl_status = 'PENDING'""",
                    (r["target_lab_id"], r["rec_type"], r["week_num"]),
                ).fetchone()[0]
                if dup == 0:
                    conn.execute(
                        """INSERT INTO agent_recommendations
                           (rec_id, week_num, rec_type, route_path, source_lab_id, target_lab_id, category,
                            units_count, util_before_target, util_before_source, priority_score, rationale,
                            estimated_saving_idr, hitl_status, head_lab_notes, created_at, decided_at)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (
                            r["rec_id"], r["week_num"], r["rec_type"], r["route_path"],
                            r["source_lab_id"], r["target_lab_id"], r["category"],
                            r["units_count"], r["util_before_target"], r["util_before_source"],
                            r["priority_score"], r["rationale"], r["estimated_saving_idr"],
                            r["hitl_status"], r["head_lab_notes"], r["created_at"], r["decided_at"],
                        ),
                    )
                    conn.execute(
                        """INSERT INTO audit_trail (event_type, actor, entity_id, summary, details, created_at)
                           VALUES (?, ?, ?, ?, ?, ?)""",
                        (
                            "ORCHESTRATOR_RECOMMENDATION",
                            "Resource Orchestrator",
                            r["rec_id"],
                            f"Rekomendasi {r['rec_type']} ({r['route_path']}) untuk {r['target_lab_id']} — {r['units_count']} unit",
                            r["rationale"],
                            now,
                        ),
                    )

    return {
        "week_num": week_num,
        "analytics": analytics,
        "decision_log": decision_log,
        "generated_recommendations": generated,
        "thresholds": {
            "idle_lt": 55.0,
            "optimal_range": [55.0, 85.0],
            "optimal_target": OPTIMAL_TARGET,
            "overload_gt": 85.0,
            "priority_trigger": PRIORITY_TRIGGER,
        },
    }
