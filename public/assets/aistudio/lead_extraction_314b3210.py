from pydantic import BaseModel, ConfigDict, Field


class LeadExtraction(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_name: str | None = None
    phone_number: str | None = None
    email: str | None = None

    requirement: str | None = None
    budget: str | None = None
    interest_level: str | None = None
    callback_time: str | None = None

    qualification_score: int | None = Field(
        default=None,
        ge=0,
        le=100,
    )

    notes: str | None = None
    is_qualified: bool = False
