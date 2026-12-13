from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class LeadCreate(BaseModel):
    customer_id: int
    call_id: int | None = None
    requirement: str | None = None
    budget: str | None = None
    interest_level: str | None = None
    callback_time: datetime | None = None
    qualification_score: int | None = Field(default=None, ge=0, le=100)
    status: str = "new"
    notes: str | None = None


class LeadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    call_id: int | None
    requirement: str | None
    budget: str | None
    interest_level: str | None
    callback_time: datetime | None
    qualification_score: int | None
    status: str
    notes: str | None
    created_at: datetime
