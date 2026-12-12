from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.user import LoginRequest, LoginResponse, RoleUpdateRequest, UserOut
from app.services import auth_service

router = APIRouter(tags=["Auth & Users"])


@router.get("/users", response_model=List[UserOut])
def get_users(db: Session = Depends(get_db)) -> List[UserOut]:
    users = auth_service.list_users(db)
    return [UserOut.model_validate(u) for u in users]


@router.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    return auth_service.login_user(db, payload)


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)


@router.patch("/me/role", response_model=UserOut)
def switch_role(
    payload: RoleUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> UserOut:
    updated = auth_service.update_user_role(db, current_user, payload.is_host)
    return UserOut.model_validate(updated)
