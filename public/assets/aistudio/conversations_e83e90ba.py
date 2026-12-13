
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.dependencies import get_db
from app.schemas.conversation import (
    ConversationMessage,
    ConversationResponse,
)
from app.services.conversation_service import process_message


router = APIRouter(
    prefix="/conversations",
    tags=["AI Conversations"],
)


@router.post("/message", response_model=ConversationResponse)
async def send_message(
    conversation_data: ConversationMessage,
    db: Session = Depends(get_db),
):
    try:
        ai_response = await process_message(
            db,
            conversation_data,
        )

        return ConversationResponse(
            call_id=conversation_data.call_id,
            customer_message=conversation_data.message,
            assistant_response=ai_response,
            language=conversation_data.language,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="AI conversation service failed",
        )
