"""Run one live Interactions smoke test with the server's configured key."""
from app.services.gemini_settings import active_config, smoke_test

if __name__ == "__main__":
    key, preferred = active_config()
    if not key:
        raise SystemExit("GEMINI_API_KEY absente : https://aistudio.google.com/apikey")
    try:
        model, reply = smoke_test(key, preferred)
        print(f"{model}: {reply.replace(key, chr(42) * 3)}")
    except Exception:
        raise SystemExit("Test Gemini impossible avec cette configuration.") from None
