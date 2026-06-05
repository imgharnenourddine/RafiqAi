from pydantic import BaseModel, field_validator

from app.language import normalize_language


class ScanRequest(BaseModel):
	language: str = "french"
	disability_type: str = "none"

	@field_validator("language")
	@classmethod
	def normalize_language_value(cls, value: str) -> str:
		return normalize_language(value)


class BookFound(BaseModel):
	id: str
	title: str
	author: str
	cover_url: str | None
	source: str
	available: bool
	description: str = ""


class ScanResponse(BaseModel):
	detected_title: str
	detected_author: str | None
	confidence: float
	books_found: list[BookFound]
	agent_message: str
	language: str
