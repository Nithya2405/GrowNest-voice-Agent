from datetime import datetime

from pydantic import BaseModel, ConfigDict


class CallCreate(BaseModel):
    customer_id: int | None = None
    direction: str
    status: str = "initiated"


class CallUpdate(BaseModel):
    customer_id: int | None = None
    status: str | None = None
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_seconds: int | None = None
    summary: str | None = None
    outcome: str | None = None
    failure_reason: str | None = None


class CallResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int | None
    direction: str
    status: str
    started_at: datetime | None
    ended_at: datetime | None
    duration_seconds: int | None
    summary: str | None
    outcome: str | None
    failure_reason: str | None
    created_at: datetime
