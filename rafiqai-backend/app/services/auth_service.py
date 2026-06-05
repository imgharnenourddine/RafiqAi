import json
import re
from datetime import datetime, timedelta

import httpx
from jose import jwt

from app.config import settings
from app.language import normalize_language

VOCAL_PARSE_PROMPT = """
You are a voice answer parser for RafiqAI, an inclusive reading assistant.
Parse 3 vocal answers to extract a user profile.

The 3 answers correspond to these questions:
Answer 0: User's first name AND their mother's first name.
Answer 1: Preferred language, English or French only.
Answer 2: Type of assistance needed: vision, reading, illiteracy, or nothing.

Language mapping rules:
- English, anglais, en -> english
- French, français, francais, fr -> french

Disability mapping rules:
- vision, visual, blind, low vision, vue, aveugle, malvoyant -> visual
- reading, dyslexia, dyslexic, lecture, lire, dyslexie -> dyslexic
- illiterate, cannot read, analphabète, analphabete -> illiterate
- nothing, none, normal, rien, aucun -> none

Return ONLY this exact JSON:
{
  "first_name": "string",
  "mother_name": "string",
  "voice_signature": "string",
  "language_preference": "english|french",
  "disability_type": "visual|dyslexic|illiterate|none",
  "confidence": 0.95,
  "error": null
}
"""

NAME_PARSE_PROMPT = """
Extract the user's first name and mother's name from one answer.
Return ONLY this JSON:
{
  "first_name": "string",
  "mother_name": "string",
  "confidence": 0.95,
  "error": null
}
If you cannot parse both names, set confidence < 0.7 and error "parse_failed".
"""

LANGUAGE_PARSE_PROMPT = """
Detect the preferred language from this answer.
Only English and French are supported.
Map English, anglais, en to english.
Map French, français, francais, fr to french.
If the answer mentions Arabic, Darija, or any unsupported language, return french with confidence 0.7.
Return ONLY this JSON:
{
  "language": "english|french",
  "confidence": 0.95,
  "error": null
}
"""

DISABILITY_PARSE_PROMPT = """
Detect the disability type from this answer.
Return ONLY this JSON:
{
  "disability_type": "visual|dyslexic|illiterate|none",
  "confidence": 0.95,
  "error": null
}
If you cannot parse it, set disability_type to "none".
"""


class AuthService:
	def generate_voice_signature(self, first_name: str, mother_name: str) -> str:
		first_clean = self._normalize_name(first_name)
		mother_clean = self._normalize_name(mother_name)
		return f"{first_clean}_{mother_clean}"

	async def parse_vocal_answers(self, answers: list[str], language: str) -> dict:
		if not settings.MISTRAL_API_KEY:
			return self._fallback_parse_answers(answers)

		user_message = (
			f"Answer 0: {answers[0]}\n"
			f"Answer 1: {answers[1]}\n"
			f"Answer 2: {answers[2]}"
		)
		parsed = await self._call_mistral_json(
			VOCAL_PARSE_PROMPT,
			f"Language: {normalize_language(language)}\n{user_message}",
		)
		if parsed.get("error") or parsed.get("confidence", 0) < 0.7:
			return self._fallback_parse_answers(answers)
		parsed["language_preference"] = normalize_language(
			parsed.get("language_preference")
		)
		parsed.setdefault(
			"voice_signature",
			self.generate_voice_signature(
				parsed.get("first_name", ""), parsed.get("mother_name", "")
			),
		)
		return parsed

	async def parse_name_answer(self, voice_answer: str, language: str) -> dict:
		local_result = self._parse_names_locally(voice_answer)
		if local_result["confidence"] >= 0.7:
			return local_result

		if not settings.MISTRAL_API_KEY:
			return local_result
		return await self._call_mistral_json(
			NAME_PARSE_PROMPT, f"Language: {normalize_language(language)}\nAnswer: {voice_answer}"
		)

	async def parse_language_answer(self, voice_answer: str, language: str) -> dict:
		text = voice_answer.lower()
		if any(item in text for item in ("english", "anglais", " en")):
			return {"language": "english", "confidence": 0.95, "error": None}
		if any(item in text for item in ("french", "français", "francais", " fr")):
			return {"language": "french", "confidence": 0.95, "error": None}
		if any(item in text for item in ("darija", "arabic", "arabe", "عربي")):
			return {"language": "french", "confidence": 0.7, "error": None}
		if not settings.MISTRAL_API_KEY:
			return {"language": "french", "confidence": 0.7, "error": None}
		return await self._call_mistral_json(
			LANGUAGE_PARSE_PROMPT,
			f"Language: {normalize_language(language)}\nAnswer: {voice_answer}",
		)

	async def parse_disability_answer(self, voice_answer: str, language: str) -> dict:
		text = voice_answer.lower()
		if any(item in text for item in ("vision", "visual", "blind", "vue", "aveugle", "malvoyant")):
			return {"disability_type": "visual", "confidence": 0.95, "error": None}
		if any(item in text for item in ("reading", "dyslexia", "dyslexic", "lecture", "lire", "dyslexie")):
			return {"disability_type": "dyslexic", "confidence": 0.95, "error": None}
		if any(item in text for item in ("illiterate", "cannot read", "analphabete", "analphabète")):
			return {"disability_type": "illiterate", "confidence": 0.95, "error": None}
		if any(item in text for item in ("nothing", "none", "normal", "rien", "aucun")):
			return {"disability_type": "none", "confidence": 0.95, "error": None}
		if not settings.MISTRAL_API_KEY:
			return {"disability_type": "none", "confidence": 0.7, "error": None}
		return await self._call_mistral_json(
			DISABILITY_PARSE_PROMPT,
			f"Language: {normalize_language(language)}\nAnswer: {voice_answer}",
		)

	def build_frontend_commands(
		self, first_name: str, language: str, disability_type: str
	) -> list[dict]:
		language = normalize_language(language)
		return [
			{
				"action": "auto_select",
				"screen": "SmartModeOnboarding",
				"field": "disability_type",
				"value": disability_type,
				"option_index": self.get_disability_option_index(disability_type),
			},
			{
				"action": "auto_select",
				"screen": "SmartModeOnboarding",
				"field": "language_preference",
				"value": language,
				"option_index": self.get_language_option_index(language),
			},
			{
				"action": "navigate",
				"screen": "HomeScreen",
				"params": {
					"user_name": first_name,
					"language": language,
					"disability_type": disability_type,
				},
			},
		]

	def get_language_option_index(self, language: str) -> int:
		return {"english": 0, "french": 1}.get(normalize_language(language), 1)

	def get_disability_option_index(self, disability_type: str) -> int:
		return {"visual": 0, "dyslexic": 1, "illiterate": 2, "none": 3}.get(
			disability_type, 3
		)

	def get_retry_message(self, language: str) -> str:
		messages = {
			"english": "I did not understand. Please try again.",
			"french": "Je n'ai pas compris, réessaie.",
		}
		return messages[normalize_language(language)]

	def get_name_confirmation(self, language: str, first_name: str, mother_name: str) -> str:
		if mother_name.lower() == "unknown":
			messages = {
				"english": f"I noted your first name: {first_name}. We can continue.",
				"french": f"J'ai note ton prenom: {first_name}. On peut continuer.",
			}
			return messages[normalize_language(language)]
		messages = {
			"english": f"Your name is {first_name} and your mother's name is {mother_name}. Is that correct?",
			"french": f"Ton prénom est {first_name} et ta mère s'appelle {mother_name}. C'est correct ?",
		}
		return messages[normalize_language(language)]

	def get_language_confirmation(self, language: str) -> str:
		messages = {
			"english": "Great, English.",
			"french": "D'accord, français.",
		}
		return messages[normalize_language(language)]

	def get_disability_confirmation(self, language: str, disability_type: str) -> str:
		messages = {
			"visual": {
				"english": "Okay, I will help with vision support.",
				"french": "D'accord, je t'aide pour la vue.",
			},
			"dyslexic": {
				"english": "Okay, I will simplify reading.",
				"french": "D'accord, je simplifie la lecture.",
			},
			"illiterate": {
				"english": "Okay, I will guide you with voice.",
				"french": "D'accord, je vais te guider avec la voix.",
			},
			"none": {
				"english": "Okay, normal mode.",
				"french": "D'accord, mode normal.",
			},
		}
		return messages.get(disability_type, messages["none"])[normalize_language(language)]

	async def _call_mistral_json(self, system_prompt: str, user_message: str) -> dict:
		if not settings.MISTRAL_API_KEY:
			return {"error": "missing_api_key", "confidence": 0.0}

		payload = {
			"model": "mistral-large-latest",
			"messages": [
				{"role": "system", "content": system_prompt},
				{"role": "user", "content": user_message},
			],
			"temperature": 0.0,
		}
		headers = {"Authorization": f"Bearer {settings.MISTRAL_API_KEY}"}
		try:
			async with httpx.AsyncClient(timeout=20) as client:
				response = await client.post(
					"https://api.mistral.ai/v1/chat/completions",
					json=payload,
					headers=headers,
				)
				response.raise_for_status()
			content = response.json()["choices"][0]["message"]["content"]
			return json.loads(content)
		except Exception:
			return {"error": "parse_failed", "confidence": 0.0}

	def create_jwt_token(self, user_id: int, first_name: str, voice_signature: str) -> str:
		now = datetime.utcnow()
		payload = {
			"sub": str(user_id),
			"first_name": first_name,
			"voice_signature": voice_signature,
			"exp": now + timedelta(days=settings.JWT_EXPIRE_DAYS),
			"iat": now,
		}
		return jwt.encode(payload, settings.JWT_SECRET_KEY, settings.JWT_ALGORITHM)

	def get_welcome_message(self, first_name: str, language: str, is_new: bool) -> str:
		language = normalize_language(language)
		if is_new:
			if language == "english":
				return f"Welcome {first_name}! I am RafiqAI, your reading assistant."
			return f"Bienvenue {first_name} ! Je suis RafiqAI, ton assistant de lecture."
		if language == "english":
			return f"Welcome back {first_name}! Do you want to continue reading?"
		return f"Bon retour {first_name} ! Veux-tu reprendre ta lecture ?"

	def _fallback_parse_answers(self, answers: list[str]) -> dict:
		names = self._parse_names_locally(answers[0])
		first_name = names.get("first_name", "")
		mother_name = names.get("mother_name", "unknown")
		language = normalize_language(answers[1])
		disability = "none"
		text = answers[2].lower()
		if any(item in text for item in ("vision", "visual", "blind", "vue", "aveugle", "malvoyant")):
			disability = "visual"
		elif any(item in text for item in ("reading", "dyslexia", "dyslexic", "lecture", "lire", "dyslexie")):
			disability = "dyslexic"
		elif any(item in text for item in ("illiterate", "cannot read", "analphabete", "analphabète")):
			disability = "illiterate"
		return {
			"first_name": first_name,
			"mother_name": mother_name,
			"voice_signature": self.generate_voice_signature(first_name, mother_name),
			"language_preference": language,
			"disability_type": disability,
			"confidence": names.get("confidence", 0.0),
			"error": None if first_name else "parse_failed",
		}

	def _parse_names_locally(self, voice_answer: str) -> dict:
		cleaned = re.sub(r"[^A-Za-zÀ-ÿ' -]", " ", voice_answer or "")
		ignored = {
			"je",
			"m",
			"appelle",
			"mon",
			"ma",
			"prenom",
			"prénom",
			"nom",
			"mere",
			"mère",
			"maman",
			"est",
			"et",
			"suis",
			"i",
			"am",
			"my",
			"name",
			"mother",
			"mom",
			"is",
			"and",
		}
		parts = [
			part.strip(" '-")
			for part in cleaned.split()
			if part.strip(" '-") and part.lower().strip(" '-") not in ignored
		]
		first_name = parts[0].title() if parts else ""
		mother_name = parts[1].title() if len(parts) > 1 else "Unknown"
		confidence = 0.95 if len(parts) > 1 else 0.8 if first_name else 0.0
		return {
			"first_name": first_name,
			"mother_name": mother_name,
			"confidence": confidence,
			"error": None if first_name else "parse_failed",
		}

	def _normalize_name(self, value: str) -> str:
		text = value.lower()
		text = (
			text.replace("é", "e")
			.replace("è", "e")
			.replace("à", "a")
			.replace("ù", "u")
			.replace("â", "a")
			.replace("ô", "o")
			.replace("î", "i")
		)
		return re.sub(r"[^a-z0-9]", "", text)
