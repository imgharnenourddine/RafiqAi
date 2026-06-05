import asyncio
import html
import re
import time
import unicodedata
from typing import Any

import httpx
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.reading_session import ReadingSession
from app.language import normalize_language

OPEN_LIBRARY_BASE = "https://openlibrary.org"
GUTENDEX_BASE = "https://gutendex.com"
TTL = 3600
POPULAR_GUTENBERG_IDS_FR = [
	"800",
	"17489",
	"17989",
	"4650",
	"14155",
	"20971",
	"20972",
	"19657",
]
POPULAR_GUTENBERG_IDS_EN = [
	"11",
	"1342",
	"1661",
	"120",
	"84",
	"46",
	"35",
	"103",
]
UNAVAILABLE_FR = (
	"Ce livre est disponible dans la bibliotheque, mais le texte complet lisible "
	"n'est pas disponible pour le moment."
)
UNAVAILABLE_EN = (
	"This book is available in the library, but the full readable text is not "
	"available right now."
)
STATIC_GUTENBERG_BOOKS = {
	"800": {
		"id": "800",
		"title": "Le tour du monde en quatre-vingts jours",
		"author": "Jules Verne",
		"description": "Roman d'aventure de Jules Verne.",
		"cover_url": "https://www.gutenberg.org/cache/epub/800/pg800.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "adventure",
		"pages": None,
		"year": 1873,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/800/pg800.txt",
	},
	"17489": {
		"id": "17489",
		"title": "Les miserables Tome I: Fantine",
		"author": "Victor Hugo",
		"description": "Premier tome du roman de Victor Hugo.",
		"cover_url": "https://www.gutenberg.org/cache/epub/17489/pg17489.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "classic",
		"pages": None,
		"year": 1862,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/17489/pg17489.txt",
	},
	"17989": {
		"id": "17989",
		"title": "Le comte de Monte-Cristo, Tome I",
		"author": "Alexandre Dumas",
		"description": "Premier tome du roman d'Alexandre Dumas.",
		"cover_url": "https://www.gutenberg.org/cache/epub/17989/pg17989.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "adventure",
		"pages": None,
		"year": 1844,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/17989/pg17989.txt",
	},
	"4650": {
		"id": "4650",
		"title": "Candide, ou l'optimisme",
		"author": "Voltaire",
		"description": "Conte philosophique de Voltaire.",
		"cover_url": "https://www.gutenberg.org/cache/epub/4650/pg4650.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "philosophy",
		"pages": None,
		"year": 1759,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/4650/pg4650.txt",
	},
	"14155": {
		"id": "14155",
		"title": "Madame Bovary",
		"author": "Gustave Flaubert",
		"description": "Roman de Gustave Flaubert.",
		"cover_url": "https://www.gutenberg.org/cache/epub/14155/pg14155.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "classic",
		"pages": None,
		"year": 1857,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/14155/pg14155.txt",
	},
	"20971": {
		"id": "20971",
		"title": "Fables de La Fontaine, livre premier",
		"author": "Jean de La Fontaine",
		"description": "Fables classiques de Jean de La Fontaine.",
		"cover_url": "https://www.gutenberg.org/cache/epub/20971/pg20971.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "children",
		"pages": None,
		"year": 1668,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/20971/pg20971.txt",
	},
	"20972": {
		"id": "20972",
		"title": "Histoires ou Contes du temps passe",
		"author": "Charles Perrault",
		"description": "Contes classiques de Charles Perrault.",
		"cover_url": "https://www.gutenberg.org/cache/epub/20972/pg20972.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "children",
		"pages": None,
		"year": 1697,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/20972/pg20972.txt",
	},
	"19657": {
		"id": "19657",
		"title": "Notre-Dame de Paris",
		"author": "Victor Hugo",
		"description": "Roman historique de Victor Hugo.",
		"cover_url": "https://www.gutenberg.org/cache/epub/19657/pg19657.cover.medium.jpg",
		"language": "french",
		"source": "gutenberg",
		"category": "history",
		"pages": None,
		"year": 1831,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/19657/pg19657.txt",
	},
	"11": {
		"id": "11",
		"title": "Alice's Adventures in Wonderland",
		"author": "Lewis Carroll",
		"description": "Classic children's fantasy novel.",
		"cover_url": "https://www.gutenberg.org/cache/epub/11/pg11.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "children",
		"pages": None,
		"year": 1865,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/11/pg11.txt",
	},
	"1342": {
		"id": "1342",
		"title": "Pride and Prejudice",
		"author": "Jane Austen",
		"description": "Classic novel by Jane Austen.",
		"cover_url": "https://www.gutenberg.org/cache/epub/1342/pg1342.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "classic",
		"pages": None,
		"year": 1813,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/1342/pg1342.txt",
	},
	"1661": {
		"id": "1661",
		"title": "The Adventures of Sherlock Holmes",
		"author": "Arthur Conan Doyle",
		"description": "Detective stories featuring Sherlock Holmes.",
		"cover_url": "https://www.gutenberg.org/cache/epub/1661/pg1661.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "mystery",
		"pages": None,
		"year": 1892,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/1661/pg1661.txt",
	},
	"120": {
		"id": "120",
		"title": "Treasure Island",
		"author": "Robert Louis Stevenson",
		"description": "Adventure novel by Robert Louis Stevenson.",
		"cover_url": "https://www.gutenberg.org/cache/epub/120/pg120.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "adventure",
		"pages": None,
		"year": 1883,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/120/pg120.txt",
	},
	"84": {
		"id": "84",
		"title": "Frankenstein",
		"author": "Mary Wollstonecraft Shelley",
		"description": "Gothic novel by Mary Shelley.",
		"cover_url": "https://www.gutenberg.org/cache/epub/84/pg84.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "classic",
		"pages": None,
		"year": 1818,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/84/pg84.txt",
	},
	"46": {
		"id": "46",
		"title": "A Christmas Carol",
		"author": "Charles Dickens",
		"description": "Christmas novella by Charles Dickens.",
		"cover_url": "https://www.gutenberg.org/cache/epub/46/pg46.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "classic",
		"pages": None,
		"year": 1843,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/46/pg46.txt",
	},
	"35": {
		"id": "35",
		"title": "The Time Machine",
		"author": "H. G. Wells",
		"description": "Science fiction novel by H. G. Wells.",
		"cover_url": "https://www.gutenberg.org/cache/epub/35/pg35.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "science fiction",
		"pages": None,
		"year": 1895,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/35/pg35.txt",
	},
	"103": {
		"id": "103",
		"title": "Around the World in Eighty Days",
		"author": "Jules Verne",
		"description": "Adventure novel by Jules Verne.",
		"cover_url": "https://www.gutenberg.org/cache/epub/103/pg103.cover.medium.jpg",
		"language": "english",
		"source": "gutenberg",
		"category": "adventure",
		"pages": None,
		"year": 1873,
		"available": True,
		"text_url": "https://www.gutenberg.org/cache/epub/103/pg103.txt",
	},
}


class LibraryService:
	def __init__(self) -> None:
		self._cache: dict[str, Any] = {}
		self._cache_time: dict[str, float] = {}

	def _get_cache(self, key: str) -> Any | None:
		if key not in self._cache:
			return None
		if time.time() - self._cache_time.get(key, 0.0) >= TTL:
			self._cache.pop(key, None)
			self._cache_time.pop(key, None)
			return None
		return self._cache[key]

	def _set_cache(self, key: str, value: Any) -> None:
		self._cache[key] = value
		self._cache_time[key] = time.time()

	async def search_books(
		self, query: str, language: str, limit: int = 10, category: str = "general"
	) -> list[dict]:
		language = normalize_language(language)
		category_key, category_terms = self._normalize_category_input(category)
		query_text = (query or "").strip()
		if category_terms:
			if not query_text or query_text.lower() in {category_key, category}:
				query_text = " ".join(category_terms)
			else:
				query_text = f"{query_text} {' '.join(category_terms)}"
		cache_key = f"search_{query_text}_{language}_{category_key}_{limit}"
		cached = self._get_cache(cache_key)
		if cached is not None:
			return cached

		open_task = self._search_open_library(query_text, language, limit, category_key)
		guten_task = self._search_gutenberg(query_text, language, limit, category_key)
		open_result, guten_result = await asyncio.gather(
			open_task, guten_task, return_exceptions=True
		)
		open_results = open_result if isinstance(open_result, list) else []
		guten_results = guten_result if isinstance(guten_result, list) else []
		static_results = self._search_static_books(query_text, language, limit, category_key)
		combined = self._dedupe_by_title(static_results + guten_results + open_results)
		self._set_cache(cache_key, combined)
		return combined

	async def get_popular(self, language: str) -> list[dict]:
		language = normalize_language(language)
		cache_key = f"popular_{language}"
		cached = self._get_cache(cache_key)
		if cached is not None:
			return cached

		book_ids = POPULAR_GUTENBERG_IDS_FR if language == "french" else POPULAR_GUTENBERG_IDS_EN
		tasks = [self._get_gutenberg_metadata(book_id) for book_id in book_ids]
		details = await asyncio.gather(*tasks, return_exceptions=True)
		books = [
			self._detail_to_book(item)
			for item in details
			if isinstance(item, dict) and item.get("id")
		]
		if not books:
			books = [
				self._detail_to_book(item)
				for item in STATIC_GUTENBERG_BOOKS.values()
				if item.get("language") == language
			]
		self._set_cache(f"popular_{language}", books)
		return books

	async def get_book_detail(self, book_id: str, source: str) -> dict:
		if source == "gutenberg":
			return await self._get_gutenberg_detail(book_id)
		return await self._get_open_library_detail(book_id)

	async def get_chapter(self, book_id: str, chapter_num: int, source: str) -> dict:
		text = ""
		if source == "gutenberg":
			text = await self._fetch_gutenberg_text(book_id)
		else:
			text = await self._fetch_openlibrary_text(book_id)
		cleaned = self._extract_readable_content(text)
		chapters = self._split_chapters(cleaned)
		chapters = [item for item in chapters if self._is_readable_chapter(item)]
		if not chapters:
			fallback = await self._unavailable_message(book_id, source)
			return {
				"book_id": book_id,
				"chapter_num": 1,
				"title": "",
				"content": fallback,
				"total_chapters": 1,
				"next_chapter": None,
				"prev_chapter": None,
			}

		total = max(1, len(chapters))
		chapter_index = min(max(chapter_num - 1, 0), total - 1)
		content = chapters[chapter_index].strip()
		title = f"Chapter {chapter_index + 1}"
		next_chapter = chapter_index + 2 if chapter_index + 1 < total else None
		prev_chapter = chapter_index if chapter_index > 0 else None
		return {
			"book_id": book_id,
			"chapter_num": chapter_index + 1,
			"title": title,
			"content": content,
			"total_chapters": total,
			"next_chapter": next_chapter,
			"prev_chapter": prev_chapter,
		}

	async def save_bookmark(
		self,
		db: AsyncSession,
		user_id: int,
		book_id: str,
		book_title: str,
		chapter_num: int,
		position_seconds: float,
		source: str,
	) -> ReadingSession:
		result = await db.execute(
			select(ReadingSession).where(
				ReadingSession.user_id == user_id,
				ReadingSession.book_id == book_id,
			)
		)
		session = result.scalar_one_or_none()
		if session is None:
			language_used = ""
			try:
				details = await self.get_book_detail(book_id, source)
				language_used = details.get("language", "")
			except Exception:
				language_used = ""
			session = ReadingSession(
				user_id=user_id,
				book_id=book_id,
				book_title=book_title,
				chapter_num=chapter_num,
				position_seconds=int(position_seconds),
				language_used=language_used,
			)
			db.add(session)
		else:
			session.book_title = book_title
			session.chapter_num = chapter_num
			session.position_seconds = int(position_seconds)

		await db.commit()
		await db.refresh(session)
		return session

	async def get_bookmark(
		self, db: AsyncSession, user_id: int, book_id: str, source: str
	) -> dict | None:
		result = await db.execute(
			select(ReadingSession).where(
				ReadingSession.user_id == user_id,
				ReadingSession.book_id == book_id,
			)
		)
		session = result.scalar_one_or_none()
		if session is None:
			return None
		return await self._build_bookmark_response(session, source)

	async def get_recent(self, db: AsyncSession, user_id: int) -> list[dict]:
		result = await db.execute(
			select(ReadingSession)
			.where(ReadingSession.user_id == user_id)
			.order_by(desc(ReadingSession.last_read_at))
			.limit(5)
		)
		sessions = result.scalars().all()
		responses = []
		for session in sessions:
			source = self._infer_source(session.book_id)
			responses.append(await self._build_bookmark_response(session, source))
		return responses

	async def _search_open_library(
		self, query: str, language: str, limit: int, category: str
	) -> list[dict]:
		search_query = query
		params = {"q": search_query, "limit": limit}
		language_code = self._map_openlibrary_language(language)
		if language_code:
			params["language"] = language_code

		async with httpx.AsyncClient(timeout=6) as client:
			response = await client.get(f"{OPEN_LIBRARY_BASE}/search.json", params=params)
			response.raise_for_status()
			data = response.json()

		results = []
		for doc in data.get("docs", [])[:limit]:
			work_key = doc.get("key", "")
			work_id = work_key.split("/")[-1] if work_key else ""
			if not work_id:
				continue
			cover_id = doc.get("cover_i")
			cover_url = (
				f"https://covers.openlibrary.org/b/id/{cover_id}-M.jpg"
				if cover_id
				else None
			)
			subjects = doc.get("subject") or []
			results.append(
				{
					"id": work_id,
					"title": doc.get("title", ""),
					"author": (doc.get("author_name") or [""])[0],
					"description": "",
					"cover_url": cover_url,
					"language": language,
					"source": "open_library",
					"category": self._normalize_category(subjects),
					"pages": doc.get("number_of_pages_median"),
					"year": doc.get("first_publish_year"),
					"available": bool(doc.get("ebook_count_i", 0)),
				}
			)
		return results

	def _search_static_books(
		self, query: str, language: str, limit: int, category: str
	) -> list[dict]:
		query_norm = self._normalize_search_text(query)
		stop_words = {"the", "and", "les", "des", "une", "un", "du", "de", "la", "le"}
		query_tokens = [
			token for token in query_norm.split()
			if len(token) > 2 and token not in stop_words
		]
		if not query_tokens and category in {"general", "recommended"}:
			return []

		results = []
		for item in STATIC_GUTENBERG_BOOKS.values():
			if item.get("language") != language:
				continue
			text = self._normalize_search_text(
				f"{item.get('title', '')} {item.get('author', '')} {item.get('category', '')}"
			)
			text_tokens = set(text.split())
			if category not in {"general", "recommended"} and category not in text:
				continue
			if query_tokens and not all(token in text_tokens for token in query_tokens):
				continue
			results.append(self._detail_to_book(item))
			if len(results) >= limit:
				break
		return results

	async def _search_gutenberg(
		self, query: str, language: str, limit: int, category: str
	) -> list[dict]:
		search_query = query
		params = {"search": search_query, "page": 1}
		lang_code = self._map_gutenberg_language(language)
		if lang_code:
			params["languages"] = lang_code

		async with httpx.AsyncClient(timeout=6) as client:
			response = await client.get(f"{GUTENDEX_BASE}/books", params=params)
			response.raise_for_status()
			data = response.json()

		results = []
		for item in data.get("results", [])[:limit]:
			formats = item.get("formats", {})
			subjects = item.get("subjects") or []
			results.append(
				{
					"id": str(item.get("id")),
					"title": item.get("title", ""),
					"author": (item.get("authors") or [{}])[0].get("name", ""),
					"description": (item.get("summaries") or [""])[0],
					"cover_url": formats.get("image/jpeg") or None,
					"language": (item.get("languages") or [language])[0],
					"source": "gutenberg",
					"category": self._normalize_category(subjects),
					"pages": None,
					"year": None,
					"available": bool(self._pick_gutenberg_text(formats)),
				}
			)
		return results

	async def _get_open_library_detail(self, work_id: str) -> dict:
		async with httpx.AsyncClient(timeout=10) as client:
			work_response = await client.get(f"{OPEN_LIBRARY_BASE}/works/{work_id}.json")
			work_response.raise_for_status()
			work = work_response.json()
			author_name = await self._fetch_openlibrary_author(client, work)

		title = work.get("title", "")
		description = work.get("description", "")
		if isinstance(description, dict):
			description = description.get("value", "")

		cover_id = (work.get("covers") or [None])[0]
		cover_url = (
			f"https://covers.openlibrary.org/b/id/{cover_id}-L.jpg" if cover_id else None
		)
		subjects = work.get("subjects") or []
		text = await self._fetch_openlibrary_text(work_id)
		cleaned = self._extract_readable_content(text)
		chapters = self._split_chapters(cleaned)
		first_chapter = chapters[0] if chapters else ""
		total_chapters = max(1, len(chapters))
		preview_text = cleaned[:500] if cleaned else ""
		return {
			"id": work_id,
			"title": title,
			"author": author_name,
			"description": description,
			"cover_url": cover_url,
			"language": self._normalize_openlibrary_language(work.get("languages"))
			or "",
			"source": "open_library",
			"category": self._normalize_category(subjects),
			"pages": None,
			"year": self._extract_year(work.get("first_publish_date", "")),
			"available": bool(text),
			"first_chapter": first_chapter,
			"total_chapters": total_chapters,
			"preview_text": preview_text,
		}

	async def _fetch_openlibrary_author(
		self, client: httpx.AsyncClient, work: dict
	) -> str:
		authors = work.get("authors") or []
		if not authors:
			return ""
		author_key = authors[0].get("author", {}).get("key", "")
		if not author_key:
			return ""
		try:
			response = await client.get(f"{OPEN_LIBRARY_BASE}{author_key}.json")
			response.raise_for_status()
			data = response.json()
			return data.get("name", "")
		except Exception:
			return ""

	async def _get_gutenberg_detail(self, book_id: str) -> dict:
		if book_id in STATIC_GUTENBERG_BOOKS:
			data = dict(STATIC_GUTENBERG_BOOKS[book_id])
			text = await self._fetch_text_url(data.get("text_url", ""))
			cleaned = self._extract_readable_content(text)
			chapters = self._split_chapters(cleaned)
			data["first_chapter"] = chapters[0] if chapters else ""
			data["total_chapters"] = max(1, len(chapters))
			data["preview_text"] = cleaned[:500] if cleaned else ""
			return data

		async with httpx.AsyncClient(timeout=6) as client:
			response = await client.get(f"{GUTENDEX_BASE}/books/{book_id}")
			response.raise_for_status()
			data = response.json()

		formats = data.get("formats", {})
		text_url = self._pick_gutenberg_text(formats)
		text = await self._fetch_text_url(text_url) if text_url else ""
		cleaned = self._extract_readable_content(text)
		chapters = self._split_chapters(cleaned)
		first_chapter = chapters[0] if chapters else ""
		total_chapters = max(1, len(chapters))
		preview_text = cleaned[:500] if cleaned else ""
		return {
			"id": str(data.get("id")),
			"title": data.get("title", ""),
			"author": (data.get("authors") or [{}])[0].get("name", ""),
			"description": (data.get("summaries") or [""])[0],
			"cover_url": formats.get("image/jpeg") or None,
			"language": (data.get("languages") or [""])[0],
			"source": "gutenberg",
			"category": self._normalize_category(data.get("subjects") or []),
			"pages": None,
			"year": None,
			"available": bool(text_url),
			"first_chapter": first_chapter,
			"total_chapters": total_chapters,
			"preview_text": preview_text,
		}

	async def _get_gutenberg_metadata(self, book_id: str) -> dict:
		if book_id in STATIC_GUTENBERG_BOOKS:
			data = dict(STATIC_GUTENBERG_BOOKS[book_id])
			data["first_chapter"] = ""
			data["total_chapters"] = 1
			data["preview_text"] = ""
			return data

		async with httpx.AsyncClient(timeout=6) as client:
			response = await client.get(f"{GUTENDEX_BASE}/books/{book_id}")
			response.raise_for_status()
			data = response.json()

		formats = data.get("formats", {})
		return {
			"id": str(data.get("id")),
			"title": data.get("title", ""),
			"author": (data.get("authors") or [{}])[0].get("name", ""),
			"description": (data.get("summaries") or [""])[0],
			"cover_url": formats.get("image/jpeg") or None,
			"language": (data.get("languages") or [""])[0],
			"source": "gutenberg",
			"category": self._normalize_category(data.get("subjects") or []),
			"pages": None,
			"year": None,
			"available": bool(self._pick_gutenberg_text(formats)),
			"first_chapter": "",
			"total_chapters": 1,
			"preview_text": "",
		}

	async def _fetch_openlibrary_text(self, work_id: str) -> str:
		try:
			async with httpx.AsyncClient(timeout=4) as client:
				editions_response = await client.get(
					f"{OPEN_LIBRARY_BASE}/works/{work_id}/editions.json?limit=1"
				)
				editions_response.raise_for_status()
				edition = (editions_response.json().get("entries") or [{}])[0]
				ocaid = edition.get("ocaid")
				if not ocaid:
					return ""

				text_url = f"https://archive.org/stream/{ocaid}/{ocaid}_djvu.txt"
				text_response = await client.get(text_url)
				if text_response.status_code != 200:
					return ""
				return self._clean_text_response(text_response.text)
		except Exception:
			return ""

	async def _fetch_gutenberg_text(self, book_id: str) -> str:
		try:
			if book_id in STATIC_GUTENBERG_BOOKS:
				text = await self._fetch_text_url(
					STATIC_GUTENBERG_BOOKS[book_id].get("text_url", "")
				)
				return text

			async with httpx.AsyncClient(timeout=10) as client:
				response = await client.get(f"{GUTENDEX_BASE}/books/{book_id}")
				response.raise_for_status()
				data = response.json()

			formats = data.get("formats", {})
			text_url = self._pick_gutenberg_text(formats)
			return await self._fetch_text_url(text_url) if text_url else ""
		except Exception:
			return ""

	async def _fetch_text_url(self, text_url: str) -> str:
		try:
			async with httpx.AsyncClient(timeout=10) as client:
				text_response = await client.get(text_url)
				text_response.raise_for_status()
				return self._clean_text_response(text_response.text)
		except Exception:
			return ""

	def _clean_text_response(self, text: str) -> str:
		if not text:
			return ""
		lower_head = text[:2000].lower()
		if "<html" in lower_head or "<!doctype" in lower_head:
			text = self._strip_html(text)
			text = html.unescape(text)
		text = re.sub(r"\r\n?", "\n", text)
		text = re.sub(r"[ \t]+", " ", text)
		text = re.sub(r"\n{3,}", "\n\n", text)
		cleaned = text.strip()
		start_match = re.search(
			r"\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\*\*\*",
			cleaned,
			flags=re.IGNORECASE | re.DOTALL,
		)
		if start_match:
			cleaned = cleaned[start_match.end():].strip()
		end_match = re.search(
			r"\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK",
			cleaned,
			flags=re.IGNORECASE,
		)
		if end_match:
			cleaned = cleaned[:end_match.start()].strip()
		lower = cleaned[:2000].lower()
		if (
			lower.startswith("full text of")
			and "skip to main content" in lower
			and ("log in" in lower or "donate" in lower)
		):
			return ""
		if self._looks_like_archive_nav(cleaned):
			return ""
		return cleaned

	def _extract_readable_content(self, text: str) -> str:
		if not text:
			return ""
		cleaned = self._clean_text_response(text)
		cleaned = self._strip_ebook_credits(cleaned)
		cleaned = self._remove_table_of_contents(cleaned)
		cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
		return cleaned.strip()

	def _strip_ebook_credits(self, text: str) -> str:
		if not text:
			return ""
		lines = text.splitlines()
		cleaned_lines = []
		skip = True
		for index, line in enumerate(lines):
			lower = line.strip().lower()
			if skip:
				if not lower:
					continue
				if any(
					phrase in lower
					for phrase in (
						"produced by",
						"ebook generated by",
						"ebook prepared by",
						"www.ebooksgratuits.com",
						"project gutenberg",
						"gutenberg",
						"transcribed",
						"proofreading",
					)
				):
					continue
				skip = False
			if index < 120 and any(
				phrase in lower
				for phrase in (
					"produced by",
					"ebook generated by",
					"www.ebooksgratuits.com",
					"project gutenberg",
				)
			):
				continue
			cleaned_lines.append(line)
		return "\n".join(cleaned_lines).strip()

	def _remove_table_of_contents(self, text: str) -> str:
		if not text:
			return ""
		pattern = (
			r"(?is)\b(table des mati[eè]res|table of contents|contents)\b.*?"
			r"(?=\n\s*(chapter|chapitre|livre|book|partie|part)\b|\n\n\S)"
		)
		cleaned = re.sub(pattern, "\n", text)
		return cleaned

	def _strip_html(self, text: str) -> str:
		text = re.sub(r"(?is)<script.*?</script>", " ", text)
		text = re.sub(r"(?is)<style.*?</style>", " ", text)
		text = re.sub(r"(?is)<nav.*?</nav>", " ", text)
		text = re.sub(r"(?is)<header.*?</header>", " ", text)
		text = re.sub(r"(?is)<footer.*?</footer>", " ", text)
		return re.sub(r"(?s)<[^>]+>", " ", text)

	def _pick_gutenberg_text(self, formats: dict[str, Any]) -> str:
		for key in (
			"text/plain; charset=utf-8",
			"text/plain; charset=us-ascii",
			"text/plain",
		):
			if key in formats:
				return formats[key]
		for key, value in formats.items():
			if key.startswith("text/plain"):
				return value
		return ""

	def _split_chapters(self, text: str) -> list[str]:
		if not text:
			return []
		text = self._remove_table_of_contents(text)
		pattern = re.compile(
			r"(?im)^(?:chapter|chapitre|livre|book)\b[^\n]*",
		)
		starts = [match.start() for match in pattern.finditer(text)]
		if len(starts) < 2:
			roman_pattern = re.compile(r"(?m)^\s*[IVXLCDM]+\s*$")
			starts = [match.start() for match in roman_pattern.finditer(text)]
		if len(starts) < 2:
			roman_pattern = re.compile(r"(?m)^\s*[IVXLCDM]+\s+[A-ZÉÈÀÙÂÊÎÔÛÇ]")
			starts = [match.start() for match in roman_pattern.finditer(text)]
		if len(starts) >= 2:
			starts.append(len(text))
			chapters = [
				text[starts[i]:starts[i + 1]].strip() for i in range(len(starts) - 1)
			]
		else:
			chapters = [text.strip()]
		chapters = [segment for segment in chapters if self._is_readable_chapter(segment)]
		return chapters

	def _is_readable_chapter(self, text: str) -> bool:
		if not text or len(text) < 500:
			return False
		lower = text[:800].lower()
		if "table des mati" in lower or "table of contents" in lower:
			return False
		if "produced by" in lower or "www.ebooksgratuits.com" in lower:
			return False
		return True

	def _looks_like_archive_nav(self, text: str) -> bool:
		lower = text[:2000].lower()
		return (
			"skip to main content" in lower
			and ("log in" in lower or "donate" in lower or "archive.org" in lower)
		)

	async def _unavailable_message(self, book_id: str, source: str) -> str:
		language = "french"
		try:
			details = await self.get_book_detail(book_id, source)
			language = details.get("language", "french") or "french"
		except Exception:
			language = "french"
		return UNAVAILABLE_EN if language == "english" else UNAVAILABLE_FR

	def _dedupe_by_title(self, books: list[dict]) -> list[dict]:
		seen: set[str] = set()
		unique = []
		for book in books:
			title = (book.get("title") or "").strip().lower()
			if not title or title in seen:
				continue
			seen.add(title)
			unique.append(book)
		return unique

	def _map_openlibrary_language(self, language: str) -> str:
		mapping = {
			"french": "fre",
			"english": "eng",
		}
		return mapping.get(language, "")

	def _map_gutenberg_language(self, language: str) -> str:
		mapping = {
			"french": "fr",
			"english": "en",
		}
		return mapping.get(language, "")

	def _normalize_openlibrary_language(self, languages: Any) -> str:
		if not languages:
			return ""
		key = languages[0].get("key", "") if isinstance(languages, list) else ""
		code = key.split("/")[-1] if key else ""
		mapping = {"fre": "french", "eng": "english"}
		return mapping.get(code, code)

	def _normalize_category(self, subjects: list[str]) -> str:
		if not subjects:
			return "general"
		return subjects[0].split("/", maxsplit=1)[0].strip().lower() or "general"

	def _normalize_search_text(self, value: str) -> str:
		normalized = unicodedata.normalize("NFKD", value or "")
		without_accents = "".join(char for char in normalized if not unicodedata.combining(char))
		return re.sub(r"[^a-z0-9]+", " ", without_accents.lower()).strip()

	def _normalize_category_input(self, category: str) -> tuple[str, list[str]]:
		value = (category or "general").strip().lower()
		mapping = {
			"recommande": ("recommended", ["classic", "popular", "roman", "classic literature"]),
			"recommended": ("recommended", ["classic", "popular", "roman", "classic literature"]),
			"developpement personnel": (
				"personal_development",
				["self improvement", "developpement personnel", "motivation"],
			),
			"personal_development": (
				"personal_development",
				["self improvement", "developpement personnel", "motivation"],
			),
			"religion": ("religion", ["religion", "spiritualite", "bible", "islam"]),
			"histoire": ("history", ["histoire", "history", "guerre", "civilization"]),
			"history": ("history", ["histoire", "history", "guerre", "civilization"]),
			"enfants": ("children", ["enfants", "children", "fairy tales", "contes"]),
			"children": ("children", ["enfants", "children", "fairy tales", "contes"]),
			"nouveautes": ("new", ["new", "recent", "classics", "roman"]),
			"new": ("new", ["new", "recent", "classics", "roman"]),
		}
		return mapping.get(value, (value or "general", []))

	def _extract_year(self, value: str) -> int | None:
		match = re.search(r"(\d{4})", value)
		return int(match.group(1)) if match else None

	def _infer_source(self, book_id: str) -> str:
		if book_id.isdigit():
			return "gutenberg"
		return "open_library"

	def _detail_to_book(self, details: dict) -> dict:
		return {
			"id": details.get("id", ""),
			"title": details.get("title", ""),
			"author": details.get("author", ""),
			"description": details.get("description", ""),
			"cover_url": details.get("cover_url"),
			"language": details.get("language", ""),
			"source": details.get("source", ""),
			"category": details.get("category", "general"),
			"pages": details.get("pages"),
			"year": details.get("year"),
			"available": details.get("available", True),
		}

	async def _build_bookmark_response(
		self, session: ReadingSession, source: str
	) -> dict:
		progress_percent = 0.0
		if session.total_duration_seconds > 0:
			progress_percent = min(
				100.0,
				session.position_seconds / session.total_duration_seconds * 100.0,
			)
		cover_url = None
		try:
			details = await self.get_book_detail(session.book_id, source)
			cover_url = details.get("cover_url")
		except Exception:
			cover_url = None

		return {
			"book_id": session.book_id,
			"book_title": session.book_title,
			"chapter_num": session.chapter_num,
			"position_seconds": float(session.position_seconds),
			"progress_percent": round(progress_percent, 2),
			"cover_url": cover_url,
		}
