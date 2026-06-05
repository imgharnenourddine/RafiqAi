from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from jose import JWTError, jwt
from jose.exceptions import ExpiredSignatureError
from pydantic import BaseModel
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.language import normalize_language
from app.models.reading_session import ReadingSession
from app.models.user import User
from app.schemas.auth import (
	AnswerQuestionRequest,
	QuestionsResponse,
	RetryResponse,
	TokenResponse,
	UserResponse,
	VocalIdentifyRequest,
)
from app.services.auth_service import AuthService

router = APIRouter()
auth_service = AuthService()


class LogoutRequest(BaseModel):
	user_id: int


class VoiceEnabledRequest(BaseModel):
	voice_enabled: bool


QUESTIONS = {
	"french": [
		{
			"id": 1,
			"text": "Dis-moi ton prénom et le prénom de ta mère.",
			"purpose": "identification",
			"hint": "Par exemple: Youssef Fatima",
		},
		{
			"id": 2,
			"text": "Tu préfères utiliser l'application en français ou en anglais ?",
			"purpose": "language",
			"hint": "Dis: français ou anglais",
		},
		{
			"id": 3,
			"text": "Tu as besoin d'aide pour la vue, la lecture, ou rien de spécial ?",
			"purpose": "disability",
			"hint": "Dis: vue, lecture ou rien",
		},
	],
	"english": [
		{
			"id": 1,
			"text": "Tell me your first name and your mother's first name.",
			"purpose": "identification",
			"hint": "For example: Youssef Fatima",
		},
		{
			"id": 2,
			"text": "Do you prefer to use the app in English or French?",
			"purpose": "language",
			"hint": "Say: English or French",
		},
		{
			"id": 3,
			"text": "Do you need help with vision, reading, or nothing special?",
			"purpose": "disability",
			"hint": "Say: vision, reading, or nothing",
		},
	],
}


@router.get("/questions", response_model=QuestionsResponse)
async def get_questions(language: str = "french") -> QuestionsResponse:
	selected_language = normalize_language(language)
	return QuestionsResponse(
		language=selected_language,
		questions=QUESTIONS[selected_language],
	)


@router.post("/identify")
async def identify_user(
	payload: VocalIdentifyRequest, db: AsyncSession = Depends(get_db)
):
	if len(payload.answers) != 3:
		return RetryResponse(
			message="Need 3 answers.",
			hint="Please answer all three questions.",
		)

	parsed = await auth_service.parse_vocal_answers(
		payload.answers, payload.detected_language
	)

	if parsed.get("error") or parsed.get("confidence", 0) < 0.7:
		return RetryResponse(
			message=auth_service.get_retry_message(payload.detected_language),
			hint="Say your first name and your mother's first name clearly.",
		)

	language_preference = normalize_language(parsed.get("language_preference"))
	voice_signature = parsed.get("voice_signature") or auth_service.generate_voice_signature(
		parsed["first_name"], parsed["mother_name"]
	)

	existing_user = await db.execute(
		select(User).where(User.voice_signature == voice_signature)
	)
	user = existing_user.scalar_one_or_none()

	if user is None:
		user = User(
			first_name=parsed["first_name"],
			mother_name=parsed["mother_name"],
			voice_signature=voice_signature,
			disability_type=parsed["disability_type"],
			language_preference=language_preference,
			is_new_user=True,
			voice_enabled=True,
		)
		db.add(user)
		await db.commit()
		await db.refresh(user)
		is_new = True
	else:
		user.last_seen_at = datetime.utcnow()
		user.language_preference = language_preference
		user.disability_type = parsed["disability_type"]
		user.is_new_user = False
		await db.commit()
		is_new = False

	token = auth_service.create_jwt_token(
		user.id, user.first_name, user.voice_signature
	)

	return TokenResponse(
		success=True,
		is_new_user=is_new,
		token=token,
		user=UserResponse.model_validate(user),
		message=auth_service.get_welcome_message(
			user.first_name, user.language_preference, is_new
		),
		frontend_commands=auth_service.build_frontend_commands(
			user.first_name,
			user.language_preference,
			user.disability_type,
		),
	)


@router.post("/answer-question")
async def answer_question(payload: AnswerQuestionRequest) -> dict:
	question_index = payload.question_index
	language = normalize_language(payload.language)

	if question_index == 0:
		parsed = await auth_service.parse_name_answer(payload.voice_answer, language)
		if parsed.get("error") or parsed.get("confidence", 0) < 0.7:
			return {
				"success": False,
				"retry": True,
				"question_index": question_index,
				"vocal_response": auth_service.get_retry_message(language),
			}
		first_name = parsed.get("first_name", "")
		mother_name = parsed.get("mother_name", "")
		return {
			"success": True,
			"question_index": question_index,
			"parsed_value": {
				"first_name": first_name,
				"mother_name": mother_name,
			},
			"frontend_command": {
				"action": "show_confirmation",
				"text": f"{first_name} {mother_name}?".strip(),
				"vocal_confirmation": auth_service.get_name_confirmation(
					language, first_name, mother_name
				),
			},
			"next_question_index": 1,
		}

	if question_index == 1:
		parsed = await auth_service.parse_language_answer(payload.voice_answer, language)
		if parsed.get("error") or parsed.get("confidence", 0) < 0.7:
			return {
				"success": False,
				"retry": True,
				"question_index": question_index,
				"vocal_response": auth_service.get_retry_message(language),
			}
		language_value = normalize_language(parsed.get("language", "french"))
		return {
			"success": True,
			"question_index": question_index,
			"parsed_value": language_value,
			"frontend_command": {
				"action": "auto_select",
				"field": "language",
				"value": language_value,
				"option_index": auth_service.get_language_option_index(language_value),
				"vocal_confirmation": auth_service.get_language_confirmation(language_value),
			},
			"next_question_index": 2,
		}

	if question_index == 2:
		parsed = await auth_service.parse_disability_answer(payload.voice_answer, language)
		if parsed.get("error") or parsed.get("confidence", 0) < 0.7:
			return {
				"success": False,
				"retry": True,
				"question_index": question_index,
				"vocal_response": auth_service.get_retry_message(language),
			}
		disability_value = parsed.get("disability_type", "none")
		return {
			"success": True,
			"question_index": question_index,
			"parsed_value": disability_value,
			"frontend_command": {
				"action": "auto_select",
				"field": "disability_type",
				"value": disability_value,
				"option_index": auth_service.get_disability_option_index(
					disability_value
				),
				"vocal_confirmation": auth_service.get_disability_confirmation(
					language, disability_value
				),
			},
			"next_question_index": None,
			"identification_complete": True,
		}

	return {
		"success": False,
		"retry": True,
		"question_index": question_index,
		"vocal_response": auth_service.get_retry_message(language),
	}


@router.post("/verify-token")
async def verify_token(payload: dict, db: AsyncSession = Depends(get_db)) -> dict:
	token = payload.get("token", "")
	try:
		decoded = jwt.decode(
			token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM]
		)
		user_id = int(decoded.get("sub", "0"))
		exp = decoded.get("exp")
	except ExpiredSignatureError:
		return {"valid": False, "error": "token_expired"}
	except JWTError:
		return {"valid": False, "error": "invalid"}
	except Exception:
		return {"valid": False, "error": "invalid"}

	result = await db.execute(select(User).where(User.id == user_id))
	user = result.scalar_one_or_none()
	if user is None:
		return {"valid": False, "error": "invalid"}

	user.language_preference = normalize_language(user.language_preference)
	result = await db.execute(
		select(ReadingSession)
		.where(ReadingSession.user_id == user.id)
		.order_by(desc(ReadingSession.last_read_at))
		.limit(1)
	)
	last_session = result.scalar_one_or_none()
	progress_percent = 0.0
	if last_session and last_session.total_duration_seconds > 0:
		progress_percent = min(
			100.0,
			last_session.position_seconds / last_session.total_duration_seconds * 100.0,
		)

	new_token = None
	if exp is not None:
		try:
			exp_dt = datetime.utcfromtimestamp(int(exp))
			if exp_dt - datetime.utcnow() < timedelta(days=7):
				new_token = auth_service.create_jwt_token(
					user.id, user.first_name, user.voice_signature
				)
		except Exception:
			new_token = None

	book_title = last_session.book_title if last_session else None
	if book_title:
		vocal_response = {
			"english": f"Welcome back {user.first_name}! Do you want to continue {book_title}?",
			"french": f"Bon retour {user.first_name} ! Tu veux continuer {book_title} ?",
		}
		frontend_command = {
			"navigate": "HomeScreen",
			"show_resume_banner": True,
			"resume_book_title": book_title,
		}
	else:
		vocal_response = {
			"english": f"Welcome back {user.first_name}!",
			"french": f"Bon retour {user.first_name} !",
		}
		frontend_command = {
			"navigate": "HomeScreen",
			"show_resume_banner": False,
			"resume_book_title": None,
		}

	return {
		"valid": True,
		"user": {
			"id": user.id,
			"first_name": user.first_name,
			"mother_name": user.mother_name,
			"language_preference": user.language_preference,
			"disability_type": user.disability_type,
			"voice_signature": user.voice_signature,
			"is_new_user": user.is_new_user,
			"voice_enabled": user.voice_enabled,
			"last_seen_at": user.last_seen_at.isoformat() if user.last_seen_at else None,
		},
		"last_session": {
			"book_id": last_session.book_id if last_session else None,
			"book_title": last_session.book_title if last_session else None,
			"chapter_num": last_session.chapter_num if last_session else None,
			"position_seconds": (
				float(last_session.position_seconds) if last_session else 0.0
			),
			"progress_percent": round(progress_percent, 2),
		},
		"frontend_command": frontend_command,
		"vocal_response": vocal_response,
		"new_token": new_token,
	}


@router.patch("/user/{user_id}/voice-enabled")
async def update_voice_enabled(
	user_id: int,
	payload: VoiceEnabledRequest,
	db: AsyncSession = Depends(get_db),
) -> dict:
	result = await db.execute(select(User).where(User.id == user_id))
	user = result.scalar_one_or_none()
	if user is None:
		raise HTTPException(status_code=404, detail="User not found")

	user.voice_enabled = payload.voice_enabled
	user.last_seen_at = datetime.utcnow()
	await db.commit()
	await db.refresh(user)
	return {
		"success": True,
		"voice_enabled": user.voice_enabled,
		"user": UserResponse.model_validate(user),
	}


@router.post("/logout")
async def logout(payload: LogoutRequest, db: AsyncSession = Depends(get_db)) -> dict:
	result = await db.execute(select(User).where(User.id == payload.user_id))
	user = result.scalar_one_or_none()
	if user is not None:
		user.last_seen_at = datetime.utcnow()
		await db.commit()
	return {
		"success": True,
		"vocal_response": {
			"english": "Goodbye! See you soon.",
			"french": "Au revoir ! À bientôt.",
		},
	}
