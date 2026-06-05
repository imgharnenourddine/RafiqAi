import pytest

from app.services.mistral_service import MAIN_SYSTEM_PROMPT, MistralService


def test_mistral_prompt_supports_only_english_and_french():
	assert "You only support English and French" in MAIN_SYSTEM_PROMPT
	assert "Always answer in the user's preferred language" in MAIN_SYSTEM_PROMPT
	assert "Never answer in Arabic or Darija" in MAIN_SYSTEM_PROMPT


@pytest.mark.asyncio
async def test_voice_command_open_library_returns_navigate_library():
	service = MistralService()
	result = await service.detect_command("open library", "english", [])
	assert result["intent"] == "NAVIGATE_LIBRARY"
	assert result["frontend_command"]["action"] == "NAVIGATE_LIBRARY"


@pytest.mark.asyncio
async def test_voice_command_ouvre_la_bibliotheque_returns_navigate_library():
	service = MistralService()
	result = await service.detect_command("ouvre la bibliothèque", "french", [])
	assert result["intent"] == "NAVIGATE_LIBRARY"
	assert result["frontend_command"]["action"] == "NAVIGATE_LIBRARY"
