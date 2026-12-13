from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from backend.app.config import settings
from backend.app.db import init_db, recover_interrupted_sessions
from backend.app.api.routes import router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    settings.screenshots_dir.mkdir(parents=True, exist_ok=True)
    init_db()
    recover_interrupted_sessions()
    yield


app = FastAPI(title="UX Autopsy", version="1.7.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def _security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()",
    )
    return response


app.include_router(router)


def mount_frontend(target_app: FastAPI, dist_dir) -> None:
    """Mount built Vite assets and SPA fallback when `dist_dir` exists."""
    if not dist_dir.is_dir():
        return
    assets_dir = dist_dir / "assets"
    if assets_dir.is_dir():
        target_app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend-assets")

    @target_app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(404, "Not found")
        candidate = (dist_dir / full_path).resolve() if full_path else None
        dist_resolved = dist_dir.resolve()
        if (
            candidate is not None
            and full_path
            and dist_resolved in candidate.parents
            and candidate.is_file()
        ):
            return FileResponse(candidate)
        return FileResponse(dist_dir / "index.html")


mount_frontend(app, settings.frontend_dist_dir)
