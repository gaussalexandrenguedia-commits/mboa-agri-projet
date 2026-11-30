"""Run one live Interactions smoke test with the server's configured key."""
from app.config import settings
from app.services.gemini_settings import active_key, smoke_test

if __name__ == "__main__":
    key = active_key()
    if not key:
        raise SystemExit("GEMINI_API_KEY absente : https://aistudio.google.com/apikey")
    try:
        print(smoke_test(key).replace(key, "[masqué]"))
    except Exception:
        raise SystemExit(f"Test Gemini impossible avec {settings.gemini_model}.") from None
