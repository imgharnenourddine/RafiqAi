import json
import time
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.conversation import Conversation
from app.models.reading_session import ReadingSession
from app.models.user import User
from app.language import normalize_language
from app.schemas.agent import AgentAction, AgentRequest, AgentResponse
from app.services.library_service import LibraryService
from app.services.mistral_service import MistralService

NAVIGATION_MAP = {
	"home": "HomeScreen",
	"library": "LibraryScreen",
	"scanner": "ScanBookScreen",
	"reader": "ReadingScreen",
	"qa": "QAScreen",
	"voice": "VoiceAssistantScreen",
	"readings": "MyReadingsScreen",
	"profile": "ProfileScreen",
	"commands": "VoiceCommandsScreen",
	"onboarding": "SmartModeOnboardingScreen",
}

VOCAL_RESPONSES = {
	"PAUSE_READING": {
		"english": "Paused. Say continue to resume.",
		"french": "Pause. Dis continuer pour reprendre.",
	},
	"RESUME_READING": {
		"english": "I will continue from where we stopped.",
		"french": "Je reprends où nous nous sommes arrêtés.",
	},
	"NEXT_CHAPTER": {
		"english": "Next chapter.",
		"french": "Chapitre suivant.",
	},
	"PREVIOUS_CHAPTER": {
		"english": "Previous chapter.",
		"french": "Chapitre précédent.",
	},
	"REPEAT_TEXT": {
		"english": "I will repeat.",
		"french": "Je répète.",
	},
	"NAVIGATE_LIBRARY": {
		"english": "Opening the library.",
		"french": "J'ouvre la bibliothèque.",
	},
	"NAVIGATE_SCANNER": {
		"english": "Opening the scanner.",
		"french": "J'ouvre le scanner.",
	},
	"NAVIGATE_HOME": {
		"english": "Going home.",
		"french": "Retour à l'accueil.",
	},
	"NAVIGATE_PROFILE": {
		"english": "Opening your profile.",
		"french": "J'ouvre ton profil.",
	},
	"START_READING": {
		"english": "Starting reading.",
		"french": "Je commence la lecture.",
	},
	"EXPLAIN_WORD": {
		"english": "Which word should I explain?",
		"french": "Quel mot veux-tu expliquer ?",
	},
	"UNKNOWN": {
		"english": "I did not understand. Please use English or French.",
		"french": "Je n'ai pas compris. Utilise le français ou l'anglais.",
	},
}


class AgentService:
	def __init__(
		self,
		mistral_service: MistralService | None = None,
		library_service: LibraryService | None = None,
	) -> None:
		self._mistral = mistral_service or MistralService()
		self._library = library_service or LibraryService()

	async def detect_language(self, voice_text: str) -> dict:
		system_prompt = f"""
Detect the language of this text.
Text: {voice_text}
Return ONLY this JSON:
{{
  "language": "english|french|unknown",
  "confidence": 0.0 to 1.0
}}
If text is just "Rafiq" or trigger word: return "unknown"
"""

		messages = [
			{"role": "system", "content": system_prompt},
			{"role": "user", "content": voice_text},
		]
		content = await self._mistral._chat_completion(
			messages=messages,
			temperature=0.1,
			max_tokens=150,
			raise_on_failure=True,
		)
		try:
			parsed = json.loads(content)
			return {
				"language": normalize_language(parsed.get("language", "unknown"), default="unknown"),
				"confidence": float(parsed.get("confidence", 0.0)),
			}
		except Exception:
			return {"language": "unknown", "confidence": 0.0}

	def build_first_contact_response(
		self,
		detected_language: str,
		confidence: float,
		is_first_time: bool,
	) -> dict:
		detected_language = normalize_language(detected_language, default="unknown")
		auto_select = detected_language if confidence > 0.8 and detected_language in {"english", "french"} else None
		return {
			"action": "DETECT_LANGUAGE",
			"detected_language": detected_language,
			"vocal_response": {
				"english": "Hello! Do you prefer English or French?",
				"french": "Bonjour ! Tu préfères le français ou l'anglais ?",
			},
			"frontend_command": {
				"action": "show_language_selection",
				"options": [
					{
						"value": "english",
						"label": "English",
					},
					{
						"value": "french",
						"label": "Français",
					},
				],
				"auto_select": auto_select,
			},
			"is_first_time": is_first_time,
		}

	def build_select_language_response(self, language: str) -> dict:
		language = normalize_language(language)
		messages = {
			"english": "Great! Tell me your first name and your mother's first name.",
			"french": "D'accord ! Dis-moi ton prénom et le prénom de ta mère.",
		}
		vocal = messages[language]
		return {
			"action": "START_IDENTIFICATION",
			"language": language,
			"vocal_response": vocal,
			"frontend_command": {
				"navigate": "SmartModeOnboarding",
				"language": language,
				"question_index": 0,
			},
		}

	async def build_user_context(self, user_id: int | None, db: AsyncSession) -> dict:
		if user_id is None:
			return {
				"user": None,
				"current_book": None,
				"reading_history": [],
				"recent_conversations": [],
				"is_returning_user": False,
			}

		result = await db.execute(select(User).where(User.id == user_id))
		user = result.scalar_one_or_none()
		if user is None:
			return {
				"user": None,
				"current_book": None,
				"reading_history": [],
				"recent_conversations": [],
				"is_returning_user": False,
			}

		result = await db.execute(
			select(ReadingSession)
			.where(ReadingSession.user_id == user_id)
			.order_by(ReadingSession.last_read_at.desc())
			.limit(1)
		)
		current_session = result.scalar_one_or_none()

		result = await db.execute(
			select(ReadingSession)
			.where(ReadingSession.user_id == user_id)
			.order_by(ReadingSession.last_read_at.desc())
			.limit(5)
		)
		sessions = result.scalars().all()

		result = await db.execute(
			select(Conversation)
			.where(Conversation.user_id == user_id)
			.order_by(Conversation.created_at.desc())
			.limit(10)
		)
		conversations = list(reversed(result.scalars().all()))

		return {
			"user": {
				"first_name": user.first_name,
				"disability_type": user.disability_type,
				"language_preference": user.language_preference,
				"member_since": str(user.created_at),
			},
			"is_returning_user": not user.is_new_user,
			"current_book": {
				"book_id": current_session.book_id if current_session else None,
				"book_title": current_session.book_title if current_session else None,
				"chapter_num": current_session.chapter_num if current_session else None,
				"position_seconds": (
					current_session.position_seconds if current_session else 0
				),
				"last_read_at": (
					str(current_session.last_read_at) if current_session else None
				),
			},
			"reading_history": [
				{
					"book_title": session.book_title,
					"chapter_num": session.chapter_num,
					"last_read_at": str(session.last_read_at),
				}
				for session in sessions
			],
			"recent_conversations": [
				{
					"role": conversation.role,
					"content": conversation.content,
					"intent": conversation.intent,
				}
				for conversation in conversations
			],
		}

	async def save_conversation(
		self,
		user_id: int,
		user_message: str,
		agent_response: str,
		intent: str,
		language: str,
		db: AsyncSession,
	) -> None:
		user_msg = Conversation(
			user_id=user_id,
			role="user",
			content=user_message,
			intent=None,
			language=language,
		)
		agent_msg = Conversation(
			user_id=user_id,
			role="assistant",
			content=agent_response,
			intent=intent,
			language=language,
		)
		db.add(user_msg)
		db.add(agent_msg)
		await db.commit()

	async def execute_action(
		self,
		intent: str,
		parameters: dict,
		request: AgentRequest,
		user_context: dict,
		db: AsyncSession,
	) -> dict:
		frontend_command: dict[str, Any] = {}
		data: dict[str, Any] = {}
		needs_llm_response = False

		if intent == "PAUSE_READING":
			frontend_command = {"action": "PAUSE_READING"}
		elif intent == "RESUME_READING":
			frontend_command = {"action": "RESUME_READING"}
		elif intent == "START_READING":
			frontend_command = {"action": "START_READING"}
		elif intent == "NEXT_CHAPTER":
			frontend_command = {"action": "NEXT_CHAPTER"}
		elif intent in {"PREV_CHAPTER", "PREVIOUS_CHAPTER"}:
			intent = "PREVIOUS_CHAPTER"
			frontend_command = {"action": "PREVIOUS_CHAPTER"}
		elif intent in {"REPEAT_PARAGRAPH", "REPEAT_TEXT"}:
			intent = "REPEAT_TEXT"
			frontend_command = {"action": "REPEAT_TEXT"}
		elif intent in {"OPEN_LIBRARY", "NAVIGATE_LIBRARY"}:
			intent = "NAVIGATE_LIBRARY"
			frontend_command = {
				"action": "NAVIGATE_LIBRARY",
				"navigate": NAVIGATION_MAP["library"],
			}
		elif intent == "NAVIGATE_HOME":
			frontend_command = {
				"action": "NAVIGATE_HOME",
				"navigate": NAVIGATION_MAP["home"],
			}
		elif intent in {"MY_PROFILE", "NAVIGATE_PROFILE"}:
			intent = "NAVIGATE_PROFILE"
			frontend_command = {
				"action": "NAVIGATE_PROFILE",
				"navigate": NAVIGATION_MAP["profile"],
			}
		elif intent in {"SCAN_BOOK", "NAVIGATE_SCANNER"}:
			intent = "NAVIGATE_SCANNER"
			frontend_command = {
				"action": "NAVIGATE_SCANNER",
				"navigate": NAVIGATION_MAP["scanner"],
				"open_camera": True,
			}
		elif intent == "WHERE_AM_I":
			current_session = await self._get_current_session(request.user_id, db)
			if current_session is None:
				data = {
					"book_title": None,
					"chapter": None,
					"position_seconds": 0,
					"progress_percent": 0,
				}
			else:
				progress = 0.0
				if current_session.total_duration_seconds > 0:
					progress = min(
						100.0,
						current_session.position_seconds
						/ current_session.total_duration_seconds
						* 100.0,
					)
				data = {
					"book_title": current_session.book_title,
					"chapter": current_session.chapter_num,
					"position_seconds": current_session.position_seconds,
					"progress_percent": round(progress, 2),
				}
		elif intent == "CHANGE_SPEED":
			speed = float(parameters.get("speed", 1.0))
			frontend_command = {"action": "change_speed", "speed": speed}
			data = {"speed": speed}
		elif intent == "CHANGE_LANGUAGE":
			new_lang = normalize_language(parameters.get("new_language", "french"))
			if request.user_id is not None:
				result = await db.execute(
					select(User).where(User.id == request.user_id)
				)
				user = result.scalar_one_or_none()
				if user is not None:
					user.language_preference = new_lang
					await db.commit()
			frontend_command = {"action": "change_language", "language": new_lang}
			data = {"new_language": new_lang}
		elif intent == "SEARCH_BOOK":
			query = parameters.get("search_query") or request.voice_text
			books = await self._library.search_books(
				query=query,
				language=request.language,
			)
			frontend_command = {"navigate": NAVIGATION_MAP["library"], "search": query}
			data = {
				"books": [
					book if isinstance(book, dict) else book.model_dump()
					for book in books[:5]
				],
				"total": len(books),
			}
		elif intent == "READ_BOOK":
			current_book = user_context.get("current_book") or {}
			book_id = (
				parameters.get("book_id")
				or current_book.get("book_id")
				or request.current_book_id
			)
			if book_id:
				source = parameters.get("source", "gutenberg")
				chapter_num = int(parameters.get("chapter", 1))
				chapter = await self._library.get_chapter(
					book_id=book_id,
					chapter_num=chapter_num,
					source=source,
				)
				data = {"chapter_content": chapter.get("content", "")}
				frontend_command = {
					"navigate": NAVIGATION_MAP["reader"],
					"book_id": book_id,
					"chapter": 1,
					"auto_start_reading": True,
				}
				if request.user_id is not None:
					book_title = (
						parameters.get("book_title")
						or current_book.get("book_title")
						or ""
					)
					session = ReadingSession(
						user_id=request.user_id,
						book_id=book_id,
						book_title=book_title,
						chapter_num=chapter_num,
						position_seconds=0,
						language_used=request.language,
					)
					db.add(session)
					await db.commit()
		elif intent in {"ANSWER_QUESTION", "EXPLAIN_WORD"}:
			intent = "EXPLAIN_WORD" if intent == "EXPLAIN_WORD" else intent
			current_book = user_context.get("current_book") or {}
			frontend_command = {
				"navigate": NAVIGATION_MAP["qa"],
				"context": current_book.get("book_id") or request.current_book_id,
			}
			chapter_content = await self._get_current_chapter_content(request, db)
			data = {
				"question": request.voice_text,
				"chapter_content": chapter_content,
			}
			needs_llm_response = True
		elif intent == "SUMMARIZE":
			chapter_content = await self._get_current_chapter_content(request, db)
			data = {"chapter_content": chapter_content}
			needs_llm_response = True
		elif intent == "TRANSLATE_WORD":
			intent = "EXPLAIN_WORD"
			word = parameters.get("word", "")
			data = {"word": word}
			needs_llm_response = True
		elif intent == "MY_READINGS":
			frontend_command = {"navigate": NAVIGATION_MAP["readings"]}
		elif intent == "VOICE_COMMANDS_HELP":
			frontend_command = {"navigate": NAVIGATION_MAP["commands"]}
		elif intent == "RESUME_LAST_BOOK":
			last_session = await self._get_current_session(request.user_id, db)
			if last_session is None:
				frontend_command = {"navigate": NAVIGATION_MAP["library"]}
				data = {
					"vocal_override": "Ma 3ndeksh qraya, khtar ktab mn lbibliothèque",
				}
			else:
				frontend_command = {
					"navigate": NAVIGATION_MAP["reader"],
					"book_id": last_session.book_id,
					"chapter": last_session.chapter_num,
					"position_seconds": last_session.position_seconds,
					"auto_start_reading": True,
				}

		return {
			"frontend_command": frontend_command,
			"data": data,
			"needs_llm_response": needs_llm_response,
		}

	def _infer_source(self, book_id: str | None) -> str:
		if book_id and book_id.isdigit():
			return "gutenberg"
		return "open_library"

	async def _get_current_session(
		self, user_id: int | None, db: AsyncSession
	) -> ReadingSession | None:
		if user_id is None:
			return None
		result = await db.execute(
			select(ReadingSession)
			.where(ReadingSession.user_id == user_id)
			.order_by(ReadingSession.last_read_at.desc())
			.limit(1)
		)
		return result.scalar_one_or_none()

	async def _get_current_chapter_content(
		self, request: AgentRequest, db: AsyncSession
	) -> str:
		current_session = await self._get_current_session(request.user_id, db)
		if current_session is None:
			return ""
		book_id = current_session.book_id
		source = self._infer_source(book_id)
		chapter = await self._library.get_chapter(
			book_id=book_id,
			chapter_num=current_session.chapter_num,
			source=source,
		)
		return chapter.get("content", "")

	def _render_vocal(
		self,
		intent: str,
		language: str,
		parameters: dict,
		user_context: dict,
		action_data: dict,
	) -> str:
		language_key = normalize_language(language)
		messages = VOCAL_RESPONSES.get(intent) or VOCAL_RESPONSES["UNKNOWN"]
		template = messages.get(language_key, messages["french"])
		current_book = user_context.get("current_book") or {}
		progress = action_data.get("progress_percent", 0)
		if action_data.get("vocal_override"):
			return action_data["vocal_override"]
		return template.format(
			query=parameters.get("search_query", ""),
			title=current_book.get("book_title") or action_data.get("book_title") or "",
			ch=current_book.get("chapter_num") or action_data.get("chapter") or 0,
			progress=progress,
			speed=parameters.get("speed", 1.0),
		)

	async def process_command(
		self,
		request: AgentRequest,
		db: AsyncSession,
	) -> AgentResponse:
		start_time = time.time()
		request.language = normalize_language(request.language)
		user_context = await self.build_user_context(request.user_id, db)
		intent_result = await self._mistral.detect_intent(
			voice_text=request.voice_text,
			language=request.language,
			current_screen=request.current_screen,
			is_reading=request.current_book_id is not None,
		)
		intent = intent_result.get("intent", "UNKNOWN")
		parameters = intent_result.get("parameters", {}) or {}
		needs_llm = bool(intent_result.get("needs_llm_response", False))

		action_result = await self.execute_action(
			intent=intent,
			parameters=parameters,
			request=request,
			user_context=user_context,
			db=db,
		)

		if needs_llm:
			vocal = await self._mistral.generate_response(
				intent=intent,
				voice_text=request.voice_text,
				action_data=action_result["data"],
				user_context=user_context,
				language=request.language,
				disability_type=request.disability_type,
			)
			source = "mistral"
		else:
			vocal = self._render_vocal(
				intent=intent,
				language=request.language,
				parameters=parameters,
				user_context=user_context,
				action_data=action_result["data"],
			)
			source = "router"

		if request.user_id is not None:
			await self.save_conversation(
				user_id=request.user_id,
				user_message=request.voice_text,
				agent_response=vocal,
				intent=intent,
				language=request.language,
				db=db,
			)

		updated_history = request.conversation_history + [
			{"role": "user", "content": request.voice_text},
			{"role": "assistant", "content": vocal},
		]
		response_time_ms = int((time.time() - start_time) * 1000)

		return AgentResponse(
			action=AgentAction(
				action=intent,
				parameters=parameters,
				vocal_response=vocal,
				frontend_command=action_result["frontend_command"],
			),
			updated_history=updated_history,
			success=True,
			data=action_result["data"],
			source=source,
			response_time_ms=response_time_ms,
		)
