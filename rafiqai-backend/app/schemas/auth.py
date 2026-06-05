from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

from app.language import normalize_language


class VocalIdentifyRequest(BaseModel):
	answers: list[str]
	detected_language: str = "french"

	@field_validator("detected_language")
	@classmethod
	def normalize_detected_language(cls, value: str) -> str:
		return normalize_language(value)


class AnswerQuestionRequest(BaseModel):
	question_index: int
	voice_answer: str
	language: str = "french"

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


class UserResponse(BaseModel):
	id: int
	first_name: str
	mother_name: str
	voice_signature: str
	disability_type: str
	language_preference: str
	is_new_user: bool
	voice_enabled: bool = True
	last_seen_at: datetime

	model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
	success: bool
	is_new_user: bool
	token: str
	user: UserResponse
	message: str
	frontend_commands: list[dict] = []


class QuestionsResponse(BaseModel):
	language: str
	questions: list[dict]


class RetryResponse(BaseModel):
	success: bool = False
	retry: bool = True
	message: str
	hint: str
