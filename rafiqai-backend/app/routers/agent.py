import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, field_validator
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.language import normalize_language
from app.models.reading_session import ReadingSession
from app.models.user import User
from app.schemas.agent import AgentAction, AgentRequest, AgentResponse
from app.services.agent_service import AgentService
from app.services.mistral_service import MistralServiceError

router = APIRouter()
agent_service = AgentService()
logger = logging.getLogger("rafiqai.agent")


class WakeRequest(BaseModel):
	language: str = "french"
	user_id: int | None = None

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


class FirstContactRequest(BaseModel):
	voice_text: str
	is_first_time: bool = True


class SelectLanguageRequest(BaseModel):
	language: str
	voice_text: str

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


@router.post("/command", response_model=AgentResponse)
async def handle_command(
	payload: AgentRequest, db: AsyncSession = Depends(get_db)
) -> AgentResponse:
	try:
		logger.info(
			"Agent command received event=%s screen=%s text=%r",
			payload.event,
			payload.current_screen,
			payload.voice_text,
		)
		print(
			f"[RafiqAI agent] event={payload.event} "
			f"screen={payload.current_screen} text={payload.voice_text!r}",
			flush=True,
		)
		if payload.voice_text in {"APP_OPEN_CONTEXT", "SCREEN_FOCUS_CONTEXT"}:
			return await build_context_guidance(payload, db)
		return await agent_service.process_command(payload, db)
	except MistralServiceError:
		raise HTTPException(
			status_code=503,
			detail="Mistral is temporarily unavailable. Please try again shortly.",
		)


async def build_context_guidance(
	payload: AgentRequest, db: AsyncSession
) -> AgentResponse:
	language = normalize_language(payload.language)
	if payload.voice_enabled is False and payload.event in {"app_open", "screen_focus"}:
		vocal_response = ""
	else:
		first_name = ""
		if payload.user_id is not None:
			result = await db.execute(select(User).where(User.id == payload.user_id))
			user = result.scalar_one_or_none()
			first_name = user.first_name if user else ""
		vocal_response = context_message(payload, language, first_name)

	return AgentResponse(
		action=AgentAction(
			action="CONTEXT_GUIDANCE",
			parameters={
				"event": payload.event,
				"current_screen": payload.current_screen,
				"current_book_id": payload.current_book_id,
				"current_book_title": payload.current_book_title,
			},
			vocal_response=vocal_response,
			frontend_command={},
		),
		updated_history=payload.conversation_history,
		success=True,
		data={"voice_enabled": payload.voice_enabled},
		source="context",
		response_time_ms=0,
	)


def context_message(payload: AgentRequest, language: str, first_name: str) -> str:
	screen = (payload.current_screen or "Home").lower()
	book_title = payload.current_book_title or "ce livre"
	if language == "english":
		if "splash" in screen:
			return "Welcome to RafiqAI. I can guide you by voice. Do you want to begin?"
		if "onboarding" in screen or "smartmode" in screen:
			return "I will ask three simple questions to adapt RafiqAI for you. Say yes or start to begin."
		if "reading" in screen:
			return f"Reading screen opened for {payload.current_book_title or 'this book'}. Press Play when you want audio reading."
		if "library" in screen:
			return "Library opened. Search for a book or choose a category."
		if "myreadings" in screen or "readings" in screen:
			return "My readings opened. You can resume a saved book."
		if "scan" in screen:
			return "Scanner opened. Align the book, then take a photo."
		if "qa" in screen or "question" in screen:
			return "Questions opened. Ask me about the current book."
		if "profile" in screen:
			return "Profile opened. You can change your preferences."
		if "home" in screen or "main" in screen:
			name = f"{first_name}, " if first_name else ""
			return f"Home opened. {name}you can continue reading, scan a book, or open the library."
		return "This page is open. Tell me what you want to do."

	if "splash" in screen:
		return "Bienvenue dans RafiqAI. Je peux te guider avec la voix. Est-ce que tu veux commencer ?"
	if "onboarding" in screen or "smartmode" in screen:
		return "Je vais te poser trois questions simples pour adapter RafiqAI. Si tu veux commencer, dis oui ou commencer."
	if "reading" in screen:
		return f"Lecture ouverte sur {book_title}. Appuie sur Play quand tu veux entendre le livre."
	if "library" in screen:
		return "Bibliotheque ouverte. Cherche un livre ou choisis une categorie."
	if "myreadings" in screen or "readings" in screen:
		return "Page Mes lectures ouverte. Tu peux reprendre un livre sauvegarde."
	if "scan" in screen:
		return "Scanner ouvert. Aligne le livre puis prends une photo."
	if "qa" in screen or "question" in screen:
		return "Questions ouvertes. Pose-moi une question sur le livre."
	if "profile" in screen:
		return "Profil ouvert. Tu peux modifier tes preferences."
	if "home" in screen or "main" in screen:
		name = f"{first_name}, " if first_name else ""
		return f"Accueil ouvert. {name}tu peux reprendre une lecture, scanner un livre ou ouvrir la bibliotheque."
	return "Cette page est ouverte. Dis-moi ce que tu veux faire."


@router.post("/wake")
async def wake_agent(
	payload: WakeRequest, db: AsyncSession = Depends(get_db)
) -> dict:
	language = normalize_language(payload.language)
	user_context = None
	if payload.user_id is not None:
		user_context = await agent_service.build_user_context(payload.user_id, db)

	profile = (user_context or {}).get("user")
	current_book = (user_context or {}).get("current_book")
	first_name = profile.get("first_name") if profile else ""
	if current_book and current_book.get("book_title"):
		vocal = {
			"english": f"Welcome back {first_name}! Do you want to continue {current_book['book_title']}?",
			"french": f"Bon retour {first_name} ! Tu veux continuer {current_book['book_title']} ?",
		}
	else:
		vocal = {
			"english": "Yes, I am listening.",
			"french": "Oui, je t'écoute.",
		}
	return {
		"vocal_response": vocal[language],
		"action": "LISTENING",
		"user_context": user_context,
		"frontend_command": {"state": "listening"},
	}


@router.post("/first-contact")
async def first_contact(payload: FirstContactRequest) -> dict:
	try:
		result = await agent_service.detect_language(payload.voice_text)
		return agent_service.build_first_contact_response(
			detected_language=result.get("language", "unknown"),
			confidence=float(result.get("confidence", 0.0)),
			is_first_time=payload.is_first_time,
		)
	except MistralServiceError:
		raise HTTPException(
			status_code=503,
			detail="Mistral is temporarily unavailable. Please try again shortly.",
		)


@router.post("/select-language")
async def select_language(payload: SelectLanguageRequest) -> dict:
	return agent_service.build_select_language_response(payload.language)


@router.get("/status/{user_id}")
async def get_status(
	user_id: int, db: AsyncSession = Depends(get_db)
) -> dict:
	result = await db.execute(
		select(ReadingSession)
		.where(ReadingSession.user_id == user_id)
		.order_by(ReadingSession.last_read_at.desc())
		.limit(1)
	)
	session = result.scalar_one_or_none()
	if session is None:
		return {
			"is_reading": False,
			"current_book": None,
			"current_chapter": None,
			"position_seconds": 0.0,
			"language": "french",
		}
	return {
		"is_reading": True,
		"current_book": session.book_id,
		"current_chapter": session.chapter_num,
		"position_seconds": float(session.position_seconds),
		"language": normalize_language(session.language_used),
	}
