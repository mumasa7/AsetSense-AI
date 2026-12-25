from typing import Optional
from pydantic import BaseModel, Field


class AssetCreate(BaseModel):
    bmn_code: str = Field(..., examples=["3.10.01.02.002"])
    nup: Optional[int] = None
    asset_name: str
    category: str
    lab_id: str
    acquisition_year: int = 2025
    unit_value_idr: int = 14500000
    is_portable: bool = True
    condition_status: str = "AKTIF"
    notes: str = ""


class AssetUpdate(BaseModel):
    asset_name: Optional[str] = None
    lab_id: Optional[str] = None
    is_portable: Optional[bool] = None
    condition_status: Optional[str] = None
    notes: Optional[str] = None


class ScheduleCreate(BaseModel):
    lab_id: str
    course_name: str
    lecturer: str
    day_of_week: str
    time_slot: str
    duration_hours: float = 2.0
    participants: int = 30
    units_required: int = 30
    category_required: str = "Laptop Operasional"


class HitlDecision(BaseModel):
    action: str = Field(..., pattern="^(APPROVED|DEFERRED|REJECTED)$")
    head_lab_notes: str = ""
    actor: str = "Pengelola BMN"
