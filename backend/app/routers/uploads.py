import os
import secrets
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Request, UploadFile, status

from app.core.config import get_settings

router = APIRouter(tags=["Uploads"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_FILE_SIZE = 8 * 1024 * 1024  # 8 MB


@router.post("/uploads")
async def upload_image(request: Request, file: UploadFile = File(...)) -> dict[str, str]:
    settings = get_settings()
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Allowed: jpg, jpeg, png, webp, gif.",
        )

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large. Maximum size is 8 MB.",
        )

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{secrets.token_hex(12)}{ext}"
    dest = upload_dir / filename
    with open(dest, "wb") as f:
        f.write(content)

    base_url = str(request.base_url).rstrip("/")
    return {
        "filename": filename,
        "url": f"{base_url}/uploads/{filename}",
    }
