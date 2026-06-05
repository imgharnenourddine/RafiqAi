from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.language import normalize_language
from app.schemas.library import (
	Book,
	BookDetail,
	BookSearchResponse,
	BookmarkRequest,
	BookmarkResponse,
	ChapterResponse,
)
from app.services.library_service import LibraryService

router = APIRouter()
library_service = LibraryService()


@router.get("/search", response_model=BookSearchResponse)
async def search_library(
	q: str,
	language: str = "french",
	limit: int = 10,
	category: str = "general",
) -> BookSearchResponse:
	language = normalize_language(language)
	books = await library_service.search_books(q, language, limit, category)
	return BookSearchResponse(
		books=books,
		total=len(books),
		query=q,
		language=language,
	)


@router.get("/popular", response_model=list[Book])
async def get_popular(language: str = "french") -> list[dict]:
	return await library_service.get_popular(normalize_language(language))


@router.get("/book/{book_id}", response_model=BookDetail)
async def get_book(book_id: str, source: str = "open_library") -> dict:
	if source not in {"open_library", "gutenberg"}:
		raise HTTPException(status_code=400, detail="Invalid source")

	return await library_service.get_book_detail(book_id, source)


@router.get("/book/{book_id}/chapter/{chapter_num}", response_model=ChapterResponse)
async def get_chapter(
	book_id: str, chapter_num: int, source: str = "open_library"
) -> dict:
	if source not in {"open_library", "gutenberg"}:
		raise HTTPException(status_code=400, detail="Invalid source")
	return await library_service.get_chapter(book_id, chapter_num, source)


@router.post("/bookmark")
async def save_bookmark(
	payload: BookmarkRequest, db: AsyncSession = Depends(get_db)
) -> dict:
	await library_service.save_bookmark(
		db,
		payload.user_id,
		payload.book_id,
		payload.book_title,
		payload.chapter_num,
		payload.position_seconds,
		payload.source,
	)
	return {"saved": True, "message": "Position sauvegardée"}


@router.get("/bookmark/{user_id}/{book_id}")
async def get_bookmark(
	user_id: int,
	book_id: str,
	source: str = "open_library",
	db: AsyncSession = Depends(get_db),
) -> BookmarkResponse | dict:
	if source not in {"open_library", "gutenberg"}:
		raise HTTPException(status_code=400, detail="Invalid source")

	result = await library_service.get_bookmark(db, user_id, book_id, source)
	if result is None:
		return {"found": False}
	return result


@router.get("/recent/{user_id}", response_model=list[BookmarkResponse])
async def get_recent(user_id: int, db: AsyncSession = Depends(get_db)) -> list[dict]:
	return await library_service.get_recent(db, user_id)


@router.get("/categories")
async def get_categories() -> list[dict]:
	return [
		{
			"id": "novel",
			"label_english": "Novels",
			"label_french": "Romans",
		},
		{
			"id": "history",
			"label_english": "History",
			"label_french": "Histoire",
		},
		{
			"id": "science",
			"label_english": "Science",
			"label_french": "Sciences",
		},
		{
			"id": "religion",
			"label_english": "Religion",
			"label_french": "Religion",
		},
		{
			"id": "children",
			"label_english": "Children",
			"label_french": "Enfants",
		},
	]
