import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from app.database import engine, Base
from app.models.user import User
from app.models.reading_session import ReadingSession
from app.models.conversation import Conversation

async def create_tables():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("✅ Tables created successfully!")
    print("Tables: users, reading_sessions, conversations")

asyncio.run(create_tables())
