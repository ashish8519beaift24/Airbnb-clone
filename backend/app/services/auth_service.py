from typing import List

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import LoginRequest, LoginResponse, UserOut


def list_users(db: Session) -> List[User]:
    return list(db.scalars(select(User).order_by(User.id)).all())


def login_user(db: Session, payload: LoginRequest) -> LoginResponse:
    user = None
    if payload.user_id is not None:
        user = db.get(User, payload.user_id)
    elif payload.email:
        user = db.scalar(select(User).where(User.email == payload.email))
    else:
        user = db.scalar(select(User).where(User.is_host.is_(False)).order_by(User.id))

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return LoginResponse(
        access_token=f"user-{user.id}",
        token_type="bearer",
        user=UserOut.model_validate(user),
    )


def update_user_role(db: Session, user: User, is_host: bool) -> User:
    user.is_host = is_host
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
