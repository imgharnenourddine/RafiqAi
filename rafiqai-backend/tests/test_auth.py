from datetime import datetime

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app
from app.database import get_db
from app.models.user import User
from app.services.auth_service import AuthService


def make_client():
    return AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    )


class FakeResult:
    def __init__(self, value):
        self._value = value

    def scalar_one_or_none(self):
        return self._value


class FakeSession:
    def __init__(self, users):
        self.users = users
        self._next_id = 1

    async def execute(self, statement):
        where = getattr(statement, "whereclause", None)
        if where is None:
            return FakeResult(None)

        left = getattr(where, "left", None)
        right = getattr(where, "right", None)
        column_name = getattr(left, "name", None)
        value = getattr(right, "value", None)

        if column_name == "voice_signature":
            user = next((u for u in self.users if u.voice_signature == value), None)
        elif column_name == "id":
            user = next((u for u in self.users if u.id == value), None)
        else:
            user = None

        return FakeResult(user)

    def add(self, user: User):
        if user.id is None:
            user.id = self._next_id
            self._next_id += 1
        if user.created_at is None:
            user.created_at = datetime.utcnow()
        if user.last_seen_at is None:
            user.last_seen_at = datetime.utcnow()
        self.users.append(user)

    async def commit(self):
        return None

    async def refresh(self, user: User):
        return None

    async def close(self):
        return None


@pytest.fixture(autouse=True)
def disable_startup(monkeypatch):
    async def _noop():
        return None

    monkeypatch.setattr("app.main.create_tables", _noop)


@pytest.fixture
def fake_db():
    users = []
    session = FakeSession(users)

    async def _override():
        yield session

    app.dependency_overrides[get_db] = _override
    try:
        yield session
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def mock_mistral(monkeypatch):
    async def _mock_parse(_self, answers, language):
        return {
            "first_name": "Youssef",
            "mother_name": "Fatima",
            "voice_signature": "youssef_fatima",
            "language_preference": "french",
            "disability_type": "none",
            "confidence": 0.95,
            "error": None,
        }

    monkeypatch.setattr(AuthService, "parse_vocal_answers", _mock_parse)


@pytest.mark.asyncio
async def test_get_questions_french(fake_db):
    async with make_client() as client:
        response = await client.get("/auth/questions?language=french")
    assert response.status_code == 200
    body = response.json()
    assert body["language"] == "french"
    assert len(body["questions"]) == 3
    assert body["questions"][0]["text"] == "Dis-moi ton prénom et le prénom de ta mère."


@pytest.mark.asyncio
async def test_get_questions_english(fake_db):
    async with make_client() as client:
        response = await client.get("/auth/questions?language=english")
    assert response.status_code == 200
    body = response.json()
    assert body["language"] == "english"
    assert len(body["questions"]) == 3
    assert body["questions"][0]["text"] == "Tell me your first name and your mother's first name."


@pytest.mark.asyncio
async def test_get_questions_darija_normalizes_to_french(fake_db):
    async with make_client() as client:
        response = await client.get("/auth/questions?language=darija")
    assert response.status_code == 200
    body = response.json()
    assert body["language"] == "french"
    assert len(body["questions"]) == 3
    assert all("darija" not in item["text"].lower() for item in body["questions"])


@pytest.mark.asyncio
async def test_new_user_registration(fake_db, mock_mistral):
    payload = {
        "answers": ["Youssef Fatima", "french", "none"],
        "detected_language": "french",
    }
    async with make_client() as client:
        response = await client.post("/auth/identify", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["is_new_user"] is True
    assert body["token"]


@pytest.mark.asyncio
async def test_returning_user(fake_db, mock_mistral):
    payload = {
        "answers": ["Youssef Fatima", "french", "none"],
        "detected_language": "french",
    }
    async with make_client() as client:
        first = await client.post("/auth/identify", json=payload)
        second = await client.post("/auth/identify", json=payload)
    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["is_new_user"] is False


@pytest.mark.asyncio
async def test_incomplete_answers(fake_db, mock_mistral):
    payload = {"answers": ["Youssef", "french"], "detected_language": "french"}
    async with make_client() as client:
        response = await client.post("/auth/identify", json=payload)
    assert response.status_code == 200
    body = response.json()
    assert body["retry"] is True


@pytest.mark.asyncio
async def test_verify_valid_token(fake_db, mock_mistral):
    payload = {
        "answers": ["Youssef Fatima", "french", "none"],
        "detected_language": "french",
    }
    async with make_client() as client:
        identify = await client.post("/auth/identify", json=payload)
        token = identify.json()["token"]
        response = await client.post("/auth/verify-token", json={"token": token})
    assert response.status_code == 200
    body = response.json()
    assert body["valid"] is True


@pytest.mark.asyncio
async def test_verify_expired_token(fake_db):
    async with make_client() as client:
        response = await client.post(
            "/auth/verify-token", json={"token": "fake.token.value"}
        )
    assert response.status_code == 200
    body = response.json()
    assert body["valid"] is False
    assert body["error"] in {"invalid", "token_expired"}
