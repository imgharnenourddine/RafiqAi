from datetime import datetime

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ReadingSession(Base):
    __tablename__ = "reading_sessions"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    book_id: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    book_title: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    chapter_num: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    position_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_duration_seconds: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0
    )
    language_used: Mapped[str] = mapped_column(String(20), nullable=False, default="french")
    started_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    last_read_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )
