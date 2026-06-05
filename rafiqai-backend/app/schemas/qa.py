from pydantic import BaseModel, field_validator

from app.language import normalize_language


class ChatRequest(BaseModel):
	user_message: str
	conversation_history: list[dict] = []
	language: str = "french"
	disability_type: str = "none"
	book_context: str = ""
	session_id: int | None = None

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


class ChatResponse(BaseModel):
	response: str
	updated_history: list[dict]
	language_used: str


class AskRequest(BaseModel):
	question: str
	book_context: str = ""
	language: str = "french"
	user_id: int | None = None
	disability_type: str = "none"

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


class AskResponse(BaseModel):
	answer: str


class CommandRequest(BaseModel):
	voice_text: str
	language: str = "french"
	conversation_history: list[dict] = []
	session_id: int | None = None

	@field_validator("language")
	@classmethod
	def normalize_command_language(cls, value: str) -> str:
		return normalize_language(value)


class CommandResponse(BaseModel):
	intent: str
	confidence: float
	extracted_text: str = ""
	language_detected: str
	parameters: dict = {}
	frontend_command: dict = {}


class SimplifyRequest(BaseModel):
	text: str
	language: str = "french"
	disability_type: str = "none"
	conversation_history: list[dict] = []

	@field_validator("language")
	@classmethod
	def normalize_simplify_language(cls, value: str) -> str:
		return normalize_language(value)
