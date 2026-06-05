SUPPORTED_LANGUAGES = {"english", "french"}
UNSUPPORTED_LANGUAGE_MESSAGE = "Only English and French are supported in this version."


def normalize_language(value: str | None, default: str = "french") -> str:
    text = (value or "").strip().lower()
    if text in {"english", "en"}:
        return "english"
    if text in {"french", "fr", "francais", "français"}:
        return "french"
    if text in {"darija", "darja", "arabic", "ar", "ar-ma", "ar-sa", "arabe", "عربية", "عربي"}:
        return default
    return text if text in SUPPORTED_LANGUAGES else default


def is_supported_language(value: str | None) -> bool:
    return normalize_language(value, default="") in SUPPORTED_LANGUAGES
