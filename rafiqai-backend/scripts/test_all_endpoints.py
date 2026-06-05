import asyncio
import os
from typing import Any

import httpx


BASE_URL = os.getenv("RAFIQAI_API_URL", "http://localhost:8000")
__test__ = False


def _ok(name: str, detail: str = "") -> bool:
    print(f"PASS {name}{': ' + detail if detail else ''}")
    return True


def _fail(name: str, detail: str) -> bool:
    print(f"FAIL {name}: {detail}")
    return False


def _json(response: httpx.Response) -> dict[str, Any] | list[Any]:
    try:
        return response.json()
    except Exception:
        return {"raw": response.text}


async def test_health(client: httpx.AsyncClient) -> bool:
    name = "1. GET /health"
    try:
        response = await client.get("/health")
        data = _json(response)
        if response.status_code == 200 and isinstance(data, dict) and data.get("status") == "ok":
            return _ok(name)
        return _fail(name, f"status={response.status_code}, body={data}")
    except Exception as exc:
        return _fail(name, str(exc))


async def test_first_contact(client: httpx.AsyncClient) -> bool:
    name = "2. POST /agent/first-contact"
    try:
        response = await client.post(
            "/agent/first-contact",
            json={"voice_text": "Rafiq", "is_first_time": True},
        )
        data = _json(response)
        if (
            response.status_code == 200
            and isinstance(data, dict)
            and data.get("action") == "DETECT_LANGUAGE"
            and "vocal_response" in data
        ):
            return _ok(name)
        return _fail(name, f"status={response.status_code}, body={data}")
    except Exception as exc:
        return _fail(name, str(exc))


async def test_select_language(client: httpx.AsyncClient) -> bool:
    name = "3. POST /agent/select-language"
    try:
        response = await client.post(
            "/agent/select-language",
            json={"language": "french", "voice_text": "français"},
        )
        data = _json(response)
        if response.status_code == 200 and isinstance(data, dict) and data.get("action") == "START_IDENTIFICATION":
            return _ok(name)
        return _fail(name, f"status={response.status_code}, body={data}")
    except Exception as exc:
        return _fail(name, str(exc))


async def test_answer_name(client: httpx.AsyncClient) -> bool:
    name = "4. POST /auth/answer-question name"
    try:
        response = await client.post(
            "/auth/answer-question",
            json={
                "question_index": 0,
                "voice_answer": "Youssef Fatima",
                "language": "french",
            },
        )
        data = _json(response)
        if response.status_code == 200 and isinstance(data, dict) and data.get("success") is True:
            return _ok(name)
        return _fail(name, f"status={response.status_code}, body={data}")
    except Exception as exc:
        return _fail(name, str(exc))


async def test_answer_language(client: httpx.AsyncClient) -> bool:
    name = "5. POST /auth/answer-question language"
    try:
        response = await client.post(
            "/auth/answer-question",
            json={
                "question_index": 1,
                "voice_answer": "french",
                "language": "french",
            },
        )
        data = _json(response)
        frontend_command = data.get("frontend_command") if isinstance(data, dict) else None
        if (
            response.status_code == 200
            and isinstance(data, dict)
            and data.get("success") is True
            and isinstance(frontend_command, dict)
            and frontend_command.get("action") == "auto_select"
        ):
            return _ok(name)
        return _fail(name, f"status={response.status_code}, body={data}")
    except Exception as exc:
        return _fail(name, str(exc))


async def test_identify(client: httpx.AsyncClient) -> tuple[bool, str | None, int | None]:
    name = "6. POST /auth/identify"
    try:
        response = await client.post(
            "/auth/identify",
            json={
                "answers": ["Youssef Fatima", "french", "visual"],
                "detected_language": "french",
            },
        )
        data = _json(response)
        if (
            response.status_code == 200
            and isinstance(data, dict)
            and data.get("success") is True
            and data.get("token")
            and isinstance(data.get("user"), dict)
        ):
            user_id = data["user"].get("id")
            return _ok(name), str(data["token"]), int(user_id) if user_id is not None else None
        return _fail(name, f"status={response.status_code}, body={data}"), None, None
    except Exception as exc:
        return _fail(name, str(exc)), None, None


async def test_library_popular(client: httpx.AsyncClient, token: str | None) -> bool:
    name = "7. GET /library/popular?language=french"
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    try:
        response = await client.get("/library/popular?language=french", headers=headers)
        data = _json(response)
        if response.status_code == 200 and isinstance(data, list):
            return _ok(name, f"{len(data)} books")
        return _fail(name, f"status={response.status_code}, body={data}")
    except Exception as exc:
        return _fail(name, str(exc))


async def test_qa_ask(client: httpx.AsyncClient, token: str | None, user_id: int | None) -> bool:
    name = "8. POST /qa/ask"
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    try:
        response = await client.post(
            "/qa/ask",
            headers=headers,
            json={
                "question": "où est le héros ?",
                "book_context": "Le héros était dans la ville...",
                "language": "french",
                "user_id": user_id or 1,
                "disability_type": "visual",
            },
        )
        data = _json(response)
        if response.status_code == 200 and isinstance(data, dict) and data.get("answer"):
            return _ok(name)
        return _fail(name, f"status={response.status_code}, body={data}")
    except Exception as exc:
        return _fail(name, str(exc))


async def main() -> None:
    print(f"Testing RafiqAI API at {BASE_URL}")
    passed = 0
    total = 8
    token: str | None = None
    user_id: int | None = None

    async with httpx.AsyncClient(base_url=BASE_URL, timeout=30) as client:
        passed += await test_health(client)
        passed += await test_first_contact(client)
        passed += await test_select_language(client)
        passed += await test_answer_name(client)
        passed += await test_answer_language(client)
        ok, token, user_id = await test_identify(client)
        passed += ok
        passed += await test_library_popular(client, token)
        passed += await test_qa_ask(client, token, user_id)

    print(f"\nTotal: {passed}/{total} tests passed")


if __name__ == "__main__":
    asyncio.run(main())
