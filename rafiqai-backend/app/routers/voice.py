from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.language import normalize_language
from app.models.reading_session import ReadingSession
from app.services.mistral_service import MistralService
from app.services.library_service import LibraryService

router = APIRouter()
mistral_service = MistralService()
library_service = LibraryService()

_preferences_store: dict[int, dict] = {}


class SessionStartRequest(BaseModel):
	user_id: int
	book_id: str
	book_title: str
	language: str = "french"


class SessionUpdateRequest(BaseModel):
	position_seconds: int
	chapter_num: int


class VoiceCommandRequest(BaseModel):
	command: str
	session_id: int
	language: str = "french"


class PreferencesUpdateRequest(BaseModel):
	speed: float | None = None
	voice_type: str | None = None
	language: str | None = None
	font_size: int | None = None


@router.post("/session/start")
async def start_session(
	payload: SessionStartRequest, db: AsyncSession = Depends(get_db)
) -> dict:
	session = ReadingSession(
		user_id=payload.user_id,
		book_id=payload.book_id,
		book_title=payload.book_title,
		chapter_num=1,
		position_seconds=0,
		total_duration_seconds=0,
		language_used=normalize_language(payload.language),
		started_at=datetime.utcnow(),
		last_read_at=datetime.utcnow(),
	)
	db.add(session)
	await db.commit()
	await db.refresh(session)
	return {"session_id": session.id}


@router.put("/session/{session_id}/update")
async def update_session(
	session_id: int, payload: SessionUpdateRequest, db: AsyncSession = Depends(get_db)
) -> dict:
	result = await db.execute(select(ReadingSession).where(ReadingSession.id == session_id))
	session = result.scalar_one_or_none()
	if session is None:
		return {"updated": False}

	session.position_seconds = payload.position_seconds
	session.chapter_num = payload.chapter_num
	session.last_read_at = datetime.utcnow()
	await db.commit()
	return {"updated": True}


@router.get("/session/resume/{user_id}")
async def resume_sessions(user_id: int, db: AsyncSession = Depends(get_db)) -> list[dict]:
	result = await db.execute(
		select(ReadingSession)
		.where(ReadingSession.user_id == user_id)
		.order_by(desc(ReadingSession.last_read_at))
		.limit(20)
	)
	sessions = result.scalars().all()
	response = []
	for session in sessions:
		unfinished = session.total_duration_seconds == 0 or (
			session.position_seconds < session.total_duration_seconds
		)
		if not unfinished:
			continue

		progress = 0.0
		if session.total_duration_seconds > 0:
			progress = min(
				100.0,
				(session.position_seconds / session.total_duration_seconds) * 100,
			)
		source = "gutenberg" if session.book_id.isdigit() else "open_library"
		cover_url = None
		try:
			details = await library_service.get_book_detail(session.book_id, source)
			cover_url = details.get("cover_url")
		except Exception:
			cover_url = None
		response.append(
			{
				"session_id": session.id,
				"book_id": session.book_id,
				"book_title": session.book_title,
				"chapter_num": session.chapter_num,
				"position_seconds": session.position_seconds,
				"progress_percent": round(progress, 2),
				"total_duration_seconds": session.total_duration_seconds,
				"source": source,
				"cover_url": cover_url,
				"last_read_at": session.last_read_at,
			}
		)
		if len(response) >= 5:
			break
	return response


@router.post("/command")
async def handle_command(payload: VoiceCommandRequest) -> dict:
	result = await mistral_service.detect_command(
		payload.command,
		normalize_language(payload.language),
		[],
		session_id=payload.session_id,
	)
	return {
		"intent": result.get("intent", ""),
		"confidence": result.get("confidence", 0.0),
		"extracted_text": result.get("extracted_text", ""),
		"language_detected": result.get("language_detected", normalize_language(payload.language)),
		"parameters": result.get("parameters", {}) or {},
		"frontend_command": result.get("frontend_command", {}) or {},
	}


@router.get("/preferences/{user_id}")
async def get_preferences(user_id: int) -> dict:
	defaults = {"speed": 1.0, "voice_type": "default", "language": "french", "font_size": 16}
	return _preferences_store.get(user_id, defaults)


@router.put("/preferences/{user_id}")
async def update_preferences(user_id: int, payload: PreferencesUpdateRequest) -> dict:
	current = _preferences_store.get(
		user_id, {"speed": 1.0, "voice_type": "default", "language": "french", "font_size": 16}
	)
	for key, value in payload.model_dump(exclude_unset=True).items():
		if value is not None:
			current[key] = value
	_preferences_store[user_id] = current
	return current
