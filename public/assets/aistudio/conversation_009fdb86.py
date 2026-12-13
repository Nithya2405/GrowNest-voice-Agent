
from pydantic import BaseModel, Field


class ConversationMessage(BaseModel):
    call_id: int
    message: str = Field(min_length=1, max_length=5000)
    language: str = "en"


class ConversationResponse(BaseModel):
    call_id: int
    customer_message: str
    assistant_response: str
    language: str
