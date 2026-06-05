from pydantic import BaseModel, field_validator

from app.language import normalize_language


class AgentRequest(BaseModel):
	voice_text: str
	language: str = "french"
	user_id: int | None = None
	disability_type: str = "none"
	event: str | None = None
	voice_enabled: bool | None = None
	current_screen: str = "home"
	current_book_id: str | None = None
	current_book_title: str | None = None
	current_chapter: int | None = None
	current_position: float = 0.0
	is_reading: bool = False
	is_speaking: bool = False
	conversation_history: list[dict] = []

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


class AgentAction(BaseModel):
	action: str
	parameters: dict = {}
	vocal_response: str
	frontend_command: dict = {}


class AgentResponse(BaseModel):
	action: AgentAction
	updated_history: list[dict]
	success: bool
	data: dict = {}
	source: str = "router"
	response_time_ms: int = 0
