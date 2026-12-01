import secrets

from fastapi import APIRouter, Header, HTTPException, Request
from pydantic import BaseModel, SecretStr

from app.config import settings
from app.core.login_limiter import allow_login_attempt
from app.services.gemini_settings import save_key, smoke_test

router = APIRouter(prefix="/api/admin/gemini", tags=["Administration Gemini"])


class GeminiKey(BaseModel):
    api_key: SecretStr


@router.post("")
def configure_gemini(
    payload: GeminiKey,
    request: Request,
    x_admin_name: str = Header(default=""),
    x_admin_token: str = Header(default=""),
):
    token = settings.gemini_admin_token
    production = settings.environment.lower() in {"production", "prod"}
    if not token or len(token) < (32 if production else 4) or not settings.gemini_key_file:
        raise HTTPException(503, "Administration Gemini non activée sur le backend.")
    source = request.client.host if request.client else "unknown"
    name_ok = secrets.compare_digest(x_admin_name.strip().encode(), settings.gemini_admin_name.encode())
    code_ok = secrets.compare_digest(x_admin_token.encode(), token.encode())
    if not name_ok or not code_ok:
        if not allow_login_attempt(f"gemini-admin:{source}", 5):
            raise HTTPException(429, "Trop de tentatives administrateur. Réessayez plus tard.")
        raise HTTPException(403, "Nom ou code administrateur incorrect.")
    key = payload.api_key.get_secret_value().strip()
    if not 20 <= len(key) <= 256 or not key.isascii() or not all(c.isalnum() or c in "-_" for c in key):
        raise HTTPException(400, "Format de clé Gemini invalide.")
    try:
        model, reply = smoke_test(key, settings.gemini_model)
    except Exception:
        raise HTTPException(502, "Test Gemini impossible : vérifiez la clé, le modèle et le quota.") from None
    try:
        save_key(key, model)
    except OSError:
        raise HTTPException(503, "Stockage de la clé indisponible.") from None
    return {"model": model, "reply": reply.replace(key, "[masqué]")}
