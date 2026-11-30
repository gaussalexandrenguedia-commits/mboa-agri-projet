import json
import os
import tempfile
from pathlib import Path

from google import genai
from google.genai import errors

from app.config import settings


def active_config() -> tuple[str | None, str | None]:
    if settings.gemini_key_file:
        try:
            value = Path(settings.gemini_key_file).read_text().strip()
        except FileNotFoundError:
            pass
        else:
            if value.startswith("{"):
                config = json.loads(value)
                return config["api_key"], config["model"]
            if value:  # files saved before model discovery was introduced
                return value, settings.gemini_model
    return settings.gemini_api_key, settings.gemini_model


def save_key(key: str, model: str) -> None:
    path = Path(settings.gemini_key_file)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as file:
        temporary = Path(file.name)
        try:
            json.dump({"api_key": key, "model": model}, file)
            file.close()
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


# Small PNG with no user data, for validating actual image support.
TEST_IMAGE = "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAJklEQVR4nO3NsQkAAAjAsP7/tF7hIASyp6ZbAoFAIBAIBAKB4EuwNof8LkGrxSIAAAAASUVORK5CYII="


def candidate_models(client, preferred: str | None):
    if preferred:
        yield preferred.removeprefix("models/")
    names = []
    for model in client.models.list():
        name = (model.name or "").removeprefix("models/")
        if (name.startswith("gemini-") and "generateContent" in (model.supported_actions or [])
                and not any(part in name for part in ("embedding", "-tts", "-live", "-image", "-audio", "-robotics"))):
            names.append(name)
    names.sort(key=lambda name: ("preview" in name or "exp" in name, "flash" not in name, name))
    yield from (name for name in dict.fromkeys(names) if name != (preferred or "").removeprefix("models/"))


def smoke_test(key: str, preferred: str | None = None) -> tuple[str, str]:
    from itertools import islice

    with genai.Client(api_key=key, http_options={"timeout": 10000}) as client:
        for model in islice(candidate_models(client, preferred), 5):
            try:
                interaction = client.interactions.create(
                    model=model,
                    input=[
                        {"type": "text", "text": "Confirme en une phrase que tu as reçu une image."},
                        {"type": "image", "mime_type": "image/png", "data": TEST_IMAGE},
                    ],
                    store=False,
                    timeout=8,
                )
            except errors.APIError as exc:
                if exc.code not in (400, 403, 404):
                    raise
                continue
            if interaction.output_text:
                return model, interaction.output_text
    raise ValueError("Aucun modèle Interactions compatible trouvé.")
