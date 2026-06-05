from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

from app.language import normalize_language


class SessionCreate(BaseModel):
	user_id: int
	book_id: str
	book_title: str
	language: str = "french"
	source: str = "gutenberg"

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


class SessionUpdate(BaseModel):
	position_seconds: float
	chapter_num: int


class ResumeResponse(BaseModel):
	session_id: int
	book_id: str
	book_title: str
	chapter_num: int
	position_seconds: float
	progress_percent: float
	language: str
	last_read_at: datetime

	model_config = ConfigDict(from_attributes=True)
