from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.language import normalize_language
from app.schemas.ocr import ScanResponse
from app.services.library_service import LibraryService
from app.services.ocr_service import (
	MAX_IMAGE_BYTES,
	SUPPORTED_CONTENT_TYPES,
	OCRService,
)

router = APIRouter()
ocr_service = OCRService()
library_service = LibraryService()


def _validation_message(language: str, error_type: str) -> str:
	messages = {
		"english": {
			"type": "Unsupported file type. Use JPG, PNG, or WEBP.",
			"size": "Image too large. Max 10MB.",
		},
		"french": {
			"type": "Type de fichier non supporté. JPG, PNG ou WEBP uniquement.",
			"size": "Image trop grande. Max 10MB.",
		},
	}
	return messages[normalize_language(language)][error_type]


def _validate_upload(upload: UploadFile, content: bytes, language: str) -> None:
	if upload.content_type not in SUPPORTED_CONTENT_TYPES:
		raise HTTPException(
			status_code=400, detail=_validation_message(language, "type")
		)
	if len(content) > MAX_IMAGE_BYTES:
		raise HTTPException(
			status_code=400, detail=_validation_message(language, "size")
		)


@router.post("/scan", response_model=ScanResponse)
async def scan_image(
	image: UploadFile = File(...),
	language: str = Form("french"),
	disability_type: str = Form("none"),
) -> ScanResponse:
	language = normalize_language(language)
	content = await image.read()
	_validate_upload(image, content, language)
	result = await ocr_service.extract_title(content)
	if result["confidence"] < 0.5:
		message = {
			"english": "The image is not clear. Please try again.",
			"french": "L'image n'est pas claire. Réessaie s'il te plaît.",
		}[language]
		return ScanResponse(
			detected_title="",
			detected_author=None,
			confidence=result["confidence"],
			books_found=[],
			agent_message=message,
			language=language,
		)
	books = await library_service.search_books(
		query=result["title"],
		language=language,
		limit=5,
	)
	message = ocr_service.generate_agent_message(result["title"], books, language)
	return ScanResponse(
		detected_title=result["title"],
		detected_author=result["author"],
		confidence=result["confidence"],
		books_found=books,
		agent_message=message,
		language=language,
	)
