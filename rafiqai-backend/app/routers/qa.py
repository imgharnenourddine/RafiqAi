from fastapi import APIRouter, HTTPException

from app.schemas.qa import (
	AskRequest,
	AskResponse,
	ChatRequest,
	ChatResponse,
	CommandRequest,
	CommandResponse,
	SimplifyRequest,
)
from app.services.mistral_service import MistralService, MistralServiceError

router = APIRouter()
mistral_service = MistralService()


@router.post("/chat", response_model=ChatResponse)
async def chat(payload: ChatRequest) -> ChatResponse:
	try:
		result = await mistral_service.chat(
			payload.user_message,
			payload.conversation_history,
			payload.language,
			payload.disability_type,
			context=payload.book_context,
			session_id=payload.session_id,
		)
		return ChatResponse(**result)
	except MistralServiceError:
		raise HTTPException(
			status_code=503,
			detail="Mistral is temporarily unavailable. Please try again shortly.",
		)


@router.post("/ask", response_model=AskResponse)
async def ask(payload: AskRequest) -> AskResponse:
	try:
		result = await mistral_service.chat(
			payload.question,
			[],
			payload.language,
			payload.disability_type,
			context=payload.book_context,
			session_id=None,
		)
		return AskResponse(answer=result["response"])
	except MistralServiceError:
		raise HTTPException(
			status_code=503,
			detail="Mistral is temporarily unavailable. Please try again shortly.",
		)


@router.post("/command", response_model=CommandResponse)
async def detect_command(payload: CommandRequest) -> CommandResponse:
	try:
		result = await mistral_service.detect_command(
			payload.voice_text,
			payload.language,
			payload.conversation_history,
			session_id=payload.session_id,
		)
		return CommandResponse(**result)
	except MistralServiceError:
		raise HTTPException(
			status_code=503,
			detail="Mistral is temporarily unavailable. Please try again shortly.",
		)


@router.post("/simplify")
async def simplify(payload: SimplifyRequest) -> dict:
	try:
		result = await mistral_service.simplify(
			payload.text,
			payload.language,
			payload.disability_type,
			payload.conversation_history,
		)
		return result
	except MistralServiceError:
		raise HTTPException(
			status_code=503,
			detail="Mistral is temporarily unavailable. Please try again shortly.",
		)
