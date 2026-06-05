import json
import os
from io import BytesIO
from pathlib import Path

import pytesseract
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

from app.language import normalize_language
from app.services.mistral_service import MistralService

MAX_IMAGE_BYTES = 10 * 1024 * 1024
SUPPORTED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
TESSERACT_LANGS = "fra+eng"
PROJECT_ROOT = Path(__file__).resolve().parents[2]
LOCAL_TESSDATA_DIR = PROJECT_ROOT / "tessdata"
TESSERACT_CANDIDATES = (
	Path(r"C:\Program Files\Tesseract-OCR\tesseract.exe"),
	Path(r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe"),
)


def _configure_tesseract() -> None:
	for candidate in TESSERACT_CANDIDATES:
		if candidate.exists():
			pytesseract.pytesseract.tesseract_cmd = str(candidate)
			break
	if LOCAL_TESSDATA_DIR.exists():
		os.environ["TESSDATA_PREFIX"] = str(LOCAL_TESSDATA_DIR)


class OCRService:
	def preprocess_image(self, image_bytes: bytes) -> Image.Image:
		image = Image.open(BytesIO(image_bytes))
		image = ImageOps.exif_transpose(image)
		image = image.convert("L")
		image = ImageEnhance.Contrast(image).enhance(2.0)
		image = image.filter(ImageFilter.SHARPEN)
		if image.width < 800:
			scale = 800 / image.width
			new_size = (int(image.width * scale), int(image.height * scale))
			image = image.resize(new_size, Image.Resampling.LANCZOS)
		return image

	async def extract_title(self, image_bytes: bytes) -> dict:
		_configure_tesseract()
		image = self.preprocess_image(image_bytes)
		tessdata_dir = str(LOCAL_TESSDATA_DIR).replace("\\", "/")
		config = f"--psm 3 --tessdata-dir {tessdata_dir} -l {TESSERACT_LANGS}"
		extracted_text = pytesseract.image_to_string(image, config=config).strip()
		mistral = MistralService()
		prompt = (
			"From this OCR text extracted from a book cover,\n"
			"extract the book title and author name.\n"
			"The text may be in French or English.\n"
			f"OCR text: {extracted_text}\n\n"
			"Return ONLY this JSON:\n"
			"{\n"
			'  "title": "extracted title or empty string",\n'
			'  "author": "extracted author or null",\n'
			'  "confidence": 0.0 to 1.0,\n'
			'  "language": "french|english"\n'
			"}"
		)
		raw_response = await mistral._chat_completion(
			messages=[
				{
					"role": "system",
					"content": "You extract structured data and return JSON only.",
				},
				{"role": "user", "content": prompt},
			],
			temperature=0.2,
			raise_on_failure=False,
		)
		parsed_title = ""
		parsed_author = None
		parsed_confidence = 0.0
		if raw_response:
			try:
				parsed = json.loads(raw_response)
				parsed_title = str(parsed.get("title", "")).strip()
				author_value = parsed.get("author")
				parsed_author = str(author_value).strip() if author_value else None
				parsed_confidence = float(parsed.get("confidence", 0.0))
			except Exception:
				pass
		if not parsed_title and extracted_text:
			parsed_title = extracted_text.splitlines()[0][:120]
			parsed_confidence = 0.5
		return {
			"title": parsed_title,
			"author": parsed_author,
			"raw_text": extracted_text,
			"confidence": max(0.0, min(parsed_confidence, 1.0)),
		}

	def generate_agent_message(self, title: str, books_found: list, language: str) -> str:
		language = normalize_language(language)
		found = bool(books_found)
		messages = {
			"english": {
				"found": f"I found '{title}' in the library. Choose a result if you want to open it.",
				"not_found": f"I could not find '{title}'. Do you want to search for something else?",
			},
			"french": {
				"found": f"J'ai trouve '{title}' dans la bibliotheque. Choisis un resultat si tu veux l'ouvrir.",
				"not_found": f"Je n'ai pas trouve '{title}'. Veux-tu chercher autre chose ?",
			},
		}
		return messages[language]["found" if found else "not_found"]
