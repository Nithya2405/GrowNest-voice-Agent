from datetime import datetime

from pydantic import BaseModel, ConfigDict


class TranscriptCreate(BaseModel):
    call_id: int
    speaker: str
    content: str
    language: str | None = None


class TranscriptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    call_id: int
    speaker: str
    content: str
    language: str | None
    timestamp: datetime
