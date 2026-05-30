from fastapi import APIRouter, Depends, File, Request, UploadFile

from backend.deps import require_staff
from backend.models import User
from backend.rate_limit import limiter
from backend.upload_service import save_uploads

router = APIRouter(tags=["upload"])


@router.post("/upload")
@limiter.limit("10/minute")
async def upload_images(
    request: Request,
    files: list[UploadFile] = File(...),
    _: User = Depends(require_staff),
):
    paths = await save_uploads(files)
    return {"paths": paths, "count": len(paths)}
