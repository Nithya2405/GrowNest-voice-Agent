from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.dependencies import get_db
from app.schemas.transcript import TranscriptCreate, TranscriptResponse
from app.services import transcript_service


router = APIRouter(
    prefix="/transcripts",
    tags=["Transcripts"],
)


@router.post(
    "/",
    response_model=TranscriptResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transcript(
    transcript_data: TranscriptCreate,
    db: Session = Depends(get_db),
):
    try:
        return transcript_service.create_transcript(db, transcript_data)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid call_id",
        )


@router.get("/", response_model=list[TranscriptResponse])
def get_transcripts(db: Session = Depends(get_db)):
    return transcript_service.get_all_transcripts(db)


@router.get("/call/{call_id}", response_model=list[TranscriptResponse])
def get_call_transcripts(
    call_id: int,
    db: Session = Depends(get_db),
):
    return transcript_service.get_transcripts_by_call(db, call_id)
