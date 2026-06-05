from pydantic import BaseModel


class Book(BaseModel):
	id: str
	title: str
	author: str
	description: str = ""
	cover_url: str | None = None
	language: str
	source: str
	category: str = "general"
	pages: int | None = None
	year: int | None = None
	available: bool = True


class BookDetail(Book):
	first_chapter: str = ""
	total_chapters: int = 1
	preview_text: str = ""


class BookSearchResponse(BaseModel):
	books: list[Book]
	total: int
	query: str
	language: str


class ChapterResponse(BaseModel):
	book_id: str
	chapter_num: int
	title: str
	content: str
	total_chapters: int
	next_chapter: int | None
	prev_chapter: int | None


class BookmarkRequest(BaseModel):
	user_id: int
	book_id: str
	book_title: str
	chapter_num: int
	position_seconds: float
	source: str


class BookmarkResponse(BaseModel):
	book_id: str
	book_title: str
	chapter_num: int
	position_seconds: float
	progress_percent: float
	cover_url: str | None = None
