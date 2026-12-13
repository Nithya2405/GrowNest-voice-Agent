from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.dependencies import get_db
from app.schemas.call import CallCreate, CallUpdate, CallResponse
from app.services import call_service


router = APIRouter(
    prefix="/calls",
    tags=["Calls"],
)


@router.post(
    "/",
    response_model=CallResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_call(
    call_data: CallCreate,
    db: Session = Depends(get_db),
):
    try:
        return call_service.create_call(db, call_data)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid customer_id",
        )


@router.get("/", response_model=list[CallResponse])
def get_calls(db: Session = Depends(get_db)):
    return call_service.get_all_calls(db)


@router.get("/{call_id}", response_model=CallResponse)
def get_call(
    call_id: int,
    db: Session = Depends(get_db),
):
    call = call_service.get_call_by_id(db, call_id)

    if not call:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Call not found",
        )

    return call


@router.patch("/{call_id}", response_model=CallResponse)
def update_call(
    call_id: int,
    call_data: CallUpdate,
    db: Session = Depends(get_db),
):
    call = call_service.get_call_by_id(db, call_id)

    if not call:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Call not found",
        )

    return call_service.update_call(db, call, call_data)
