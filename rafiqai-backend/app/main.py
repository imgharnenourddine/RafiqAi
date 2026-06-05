from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import create_tables
from app.routers import agent, auth, library, ocr, qa, voice

app = FastAPI(title="RafiqAI Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(voice.router, prefix="/voice", tags=["voice"])
app.include_router(qa.router, prefix="/qa", tags=["qa"])
app.include_router(ocr.router, prefix="/ocr", tags=["ocr"])
app.include_router(library.router, prefix="/library", tags=["library"])
app.include_router(agent.router, prefix="/agent", tags=["agent"])


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": "1.0.0"}


@app.on_event("startup")
async def on_startup() -> None:
    await create_tables()
