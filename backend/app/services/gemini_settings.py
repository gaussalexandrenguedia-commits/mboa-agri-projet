import os
import tempfile
from pathlib import Path

from google import genai

from app.config import settings


def active_key() -> str | None:
    if settings.gemini_key_file:
        try:
            return Path(settings.gemini_key_file).read_text().strip() or settings.gemini_api_key
        except FileNotFoundError:
            pass
    return settings.gemini_api_key


def save_key(key: str) -> None:
    path = Path(settings.gemini_key_file)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as file:
        temporary = Path(file.name)
        try:
            file.write(key)
            file.close()
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def smoke_test(key: str) -> str:
    with genai.Client(api_key=key) as client:
        interaction = client.interactions.create(
            model=settings.gemini_model,
            input="Réponds en une courte phrase pour confirmer que Gemini fonctionne.",
            store=False,
            timeout=30,
        )
    if not interaction.output_text:
        raise ValueError("Réponse Gemini vide")
    return interaction.output_text
