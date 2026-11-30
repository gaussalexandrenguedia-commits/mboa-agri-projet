import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.config import settings
from app.routers.gemini_admin import router
from app.services.gemini_settings import active_config


class GeminiAdminTest(unittest.TestCase):
    def test_only_authorized_verified_key_is_saved(self):
        app = FastAPI()
        app.include_router(router)
        admin_token = "a" * 32
        key = "test-key-not-a-real-secret"
        with tempfile.TemporaryDirectory() as folder, TestClient(app) as client:
            path = Path(folder, "gemini.json")
            with (
                patch.object(settings, "gemini_key_file", str(path)),
                patch.object(settings, "gemini_admin_token", admin_token),
                patch("app.routers.gemini_admin.smoke_test") as smoke,
            ):
                route = "/api/admin/gemini"
                payload = {"api_key": key}
                headers = {"X-Admin-Name": "GAUSS", "X-Admin-Token": admin_token}
                self.assertEqual(client.post(route, json=payload).status_code, 403)
                self.assertEqual(client.post(route, json=payload, headers={**headers, "X-Admin-Name": "autre"}).status_code, 403)
                smoke.assert_not_called()
                self.assertFalse(path.exists())

                smoke.return_value = ("gemini-test", f"Bonjour {key}")
                response = client.post(route, json=payload, headers=headers)
                self.assertEqual(response.status_code, 200)
                self.assertNotIn(key, response.text)
                self.assertEqual(active_config(), (key, "gemini-test"))

                smoke.side_effect = ValueError()
                response = client.post(route, json={"api_key": key + "-new"}, headers=headers)
                self.assertEqual(response.status_code, 502)
                self.assertEqual(active_config(), (key, "gemini-test"))
