from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers.gemini_admin import router as gemini_admin_router

from app.routers.auth import router as auth_router
from app.routers.scan import router as scan_router
from app.routers.diagnostic import router as diagnostic_router
from app.routers.alerts import legacy_router as alert_legacy_router
from app.routers.alerts import router as alert_router
from app.routers.pathology import router as pathology_router
from app.routers.commune import router as commune_router
from app.routers.profile import router as profile_router
from app.routers.ai_legacy import router as ai_legacy_router

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="The backend for the MBOA AGRI Mobile app, for plants deseases diognostic and alert"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(gemini_admin_router)
app.include_router(scan_router)
app.include_router(diagnostic_router)
app.include_router(alert_router)
app.include_router(alert_legacy_router)
app.include_router(pathology_router)
app.include_router(commune_router)
app.include_router(profile_router)
app.include_router(ai_legacy_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "Ok", "service": settings.app_name}


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "Welcome to the MBOA AGRI API"}
