import json
from typing import Any

import httpx

from app.config import settings
from app.language import normalize_language


class MistralServiceError(RuntimeError):
	pass


MAIN_SYSTEM_PROMPT = (
	"You are RafiqAI, an inclusive AI reading assistant for people with visual "
	"impairments, dyslexia, or reading difficulties. You only support English "
	"and French. Always answer in the user's preferred language. Keep responses "
	"short, clear, and suitable for voice output, maximum 3 sentences. Never "
	"answer in Arabic or Darija. If the user uses Arabic or Darija, politely ask "
	"them to continue in English or French."
)


class MistralService:
	_session_histories: dict[int, list[dict]] = {}

	def __init__(self) -> None:
		self._base_url = "https://api.mistral.ai/v1"
		self._model = "mistral-large-latest"
		self._timeout = 10
		self._max_tokens = 300
		self._retries = 2

	async def detect_intent(
		self,
		voice_text: str,
		language: str,
		current_screen: str,
		is_reading: bool,
	) -> dict:
		language = normalize_language(language)
		local = self._detect_intent_locally(voice_text)
		if local["intent"] != "UNKNOWN" or not settings.MISTRAL_API_KEY:
			return local

		system_prompt = f"""
You are an intent detector for a voice reading app.
Only English and French commands are supported.

Current context:
- Language: {language}
- Current screen: {current_screen}
- Is reading now: {is_reading}

Supported commands:
English: start, pause, continue, repeat, next chapter, previous chapter,
explain this word, open library, scan a book, go home, open profile.
French: commencer, pause, continuer, répète, chapitre suivant,
chapitre précédent, explique ce mot, ouvre la bibliothèque, scanne un livre,
accueil, ouvre le profil.

Return ONLY this JSON:
{{
  "intent": "NAVIGATE_HOME|NAVIGATE_LIBRARY|NAVIGATE_PROFILE|NAVIGATE_SCANNER|START_READING|PAUSE_READING|RESUME_READING|REPEAT_TEXT|NEXT_CHAPTER|PREVIOUS_CHAPTER|EXPLAIN_WORD|UNKNOWN",
  "confidence": 0.0,
  "parameters": {{"word": "if EXPLAIN_WORD"}},
  "needs_llm_response": false
}}
"""
		content = await self._chat_completion(
			messages=[
				{"role": "system", "content": system_prompt},
				{"role": "user", "content": voice_text},
			],
			temperature=0.1,
			max_tokens=150,
			raise_on_failure=True,
		)
		try:
			parsed = json.loads(content)
			return {
				"intent": parsed.get("intent", "UNKNOWN"),
				"confidence": float(parsed.get("confidence", 0.0)),
				"parameters": parsed.get("parameters", {}) or {},
				"needs_llm_response": bool(parsed.get("needs_llm_response", False)),
			}
		except Exception as exc:
			raise MistralServiceError("Invalid JSON from Mistral") from exc

	def _detect_intent_locally(self, voice_text: str) -> dict:
		text = voice_text.lower().strip()
		intent = "UNKNOWN"
		if any(cmd in text for cmd in ("open library", "ouvre la bibliothèque", "ouvre la bibliotheque")):
			intent = "NAVIGATE_LIBRARY"
		elif any(cmd in text for cmd in ("go home", "accueil")):
			intent = "NAVIGATE_HOME"
		elif any(cmd in text for cmd in ("open profile", "ouvre le profil")):
			intent = "NAVIGATE_PROFILE"
		elif any(cmd in text for cmd in ("scan a book", "scanne un livre")):
			intent = "NAVIGATE_SCANNER"
		elif any(cmd in text for cmd in ("start", "commencer")):
			intent = "START_READING"
		elif "pause" in text:
			intent = "PAUSE_READING"
		elif any(cmd in text for cmd in ("continue", "continuer")):
			intent = "RESUME_READING"
		elif any(cmd in text for cmd in ("repeat", "répète", "repete")):
			intent = "REPEAT_TEXT"
		elif any(cmd in text for cmd in ("next chapter", "chapitre suivant")):
			intent = "NEXT_CHAPTER"
		elif any(cmd in text for cmd in ("previous chapter", "chapitre précédent", "chapitre precedent")):
			intent = "PREVIOUS_CHAPTER"
		elif any(cmd in text for cmd in ("explain this word", "explique ce mot")):
			intent = "EXPLAIN_WORD"
		return {
			"intent": intent,
			"confidence": 0.95 if intent != "UNKNOWN" else 0.0,
			"parameters": {},
			"needs_llm_response": intent == "EXPLAIN_WORD",
		}

	async def generate_response(
		self,
		intent: str,
		voice_text: str,
		action_data: dict,
		user_context: dict,
		language: str,
		disability_type: str,
	) -> str:
		language = normalize_language(language)
		system_prompt = (
			f"{MAIN_SYSTEM_PROMPT}\nUser language: {language}\n"
			f"User disability: {disability_type}\nTask: {intent}"
		)
		user_message = voice_text
		if intent == "EXPLAIN_WORD":
			user_message = f"Explain this word simply: {action_data.get('word', voice_text)}"
		response = await self._chat_completion(
			messages=[
				{"role": "system", "content": system_prompt},
				{"role": "user", "content": user_message},
			],
			temperature=0.7,
			max_tokens=300,
			raise_on_failure=True,
		)
		return response

	async def chat(
		self,
		user_message: str,
		conversation_history: list[dict],
		language: str,
		disability_type: str,
		context: str = "",
		session_id: int | None = None,
	) -> dict:
		language = normalize_language(language)
		system_prompt = (
			f"{MAIN_SYSTEM_PROMPT}\nCurrent language: {language}\n"
			f"User disability: {disability_type}\nCurrent book context: {context}"
		)
		history = self._resolve_history(session_id, conversation_history)
		messages = [
			{"role": "system", "content": system_prompt},
			*history,
			{"role": "user", "content": user_message},
		]
		response = await self._chat_completion(
			messages=messages,
			temperature=0.7,
			raise_on_failure=True,
		)
		updated_history = [
			*history,
			{"role": "user", "content": user_message},
			{"role": "assistant", "content": response},
		]
		self._store_history(session_id, updated_history)
		return {
			"response": response,
			"updated_history": updated_history,
			"language_used": language,
		}

	async def detect_command(
		self,
		voice_text: str,
		language: str,
		conversation_history: list[dict],
		session_id: int | None = None,
	) -> dict:
		result = self._detect_intent_locally(voice_text)
		intent = result["intent"]
		return {
			"intent": intent,
			"confidence": result["confidence"],
			"extracted_text": "",
			"language_detected": normalize_language(language),
			"parameters": result.get("parameters", {}) or {},
			"frontend_command": {"action": intent} if intent != "UNKNOWN" else {},
		}

	async def simplify(
		self,
		text: str,
		language: str,
		disability_type: str,
		conversation_history: list[dict],
	) -> dict:
		language = normalize_language(language)
		system_prompt = (
			f"{MAIN_SYSTEM_PROMPT}\nSimplify this text for a {disability_type} "
			f"user in {language}. Keep it under 3 sentences."
		)
		simplified = await self._chat_completion(
			messages=[
				{"role": "system", "content": system_prompt},
				*conversation_history,
				{"role": "user", "content": text},
			],
			temperature=0.4,
			raise_on_failure=True,
		)
		updated_history = [
			*conversation_history,
			{"role": "user", "content": text},
			{"role": "assistant", "content": simplified},
		]
		return {"simplified": simplified, "updated_history": updated_history}

	def _resolve_history(
		self, session_id: int | None, conversation_history: list[dict]
	) -> list[dict]:
		if session_id is None:
			return list(conversation_history)
		stored = self._session_histories.get(session_id)
		if stored is not None:
			return list(stored)
		return list(conversation_history)

	def _store_history(self, session_id: int | None, history: list[dict]) -> None:
		if session_id is not None:
			self._session_histories[session_id] = list(history)

	async def _chat_completion(
		self,
		messages: list[dict],
		temperature: float,
		max_tokens: int | None = None,
		raise_on_failure: bool = False,
	) -> str:
		if not settings.MISTRAL_API_KEY:
			if raise_on_failure:
				raise MistralServiceError("Missing Mistral API key")
			return ""

		headers = {"Authorization": f"Bearer {settings.MISTRAL_API_KEY}"}
		payload = {
			"model": self._model,
			"messages": messages,
			"max_tokens": max_tokens or self._max_tokens,
			"temperature": temperature,
		}
		for attempt in range(self._retries + 1):
			try:
				async with httpx.AsyncClient(
					base_url=self._base_url, timeout=self._timeout
				) as client:
					response = await client.post(
						"/chat/completions", json=payload, headers=headers
					)
				response.raise_for_status()
				data: dict[str, Any] = response.json()
				return data["choices"][0]["message"]["content"].strip()
			except Exception as exc:
				if attempt >= self._retries:
					if raise_on_failure:
						raise MistralServiceError("Mistral API failure") from exc
					return ""
		return ""
