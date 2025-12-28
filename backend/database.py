from sqlalchemy import create_engine, Column, String, DateTime, Text, Integer, ForeignKey, Index
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

# Database URL
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/urist"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# Models
class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    avatar = Column(String, nullable=True)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class Chat(Base):
    __tablename__ = "chats"

    id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationship
    messages = relationship("Message", back_populates="chat", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(String, primary_key=True)
    chat_id = Column(String, ForeignKey("chats.id"), nullable=False)
    content = Column(Text, nullable=False)
    role = Column(String, nullable=False)  # 'user' or 'assistant'
    user_id = Column(String, ForeignKey("users.id"), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationship
    chat = relationship("Chat", back_populates="messages")


class Law(Base):
    __tablename__ = "laws"
    
    id = Column(String, primary_key=True)
    document_number = Column(String, index=True)  # Номер документа (например, O'RQ-1105)
    document_type = Column(String, index=True)  # Тип: Конституция, Кодекс, Закон, Указ и т.д.
    title = Column(String, nullable=False)  # Название документа (без индекса из-за больших размеров)
    title_uz = Column(String)  # Название на узбекском
    title_ru = Column(String)  # Название на русском
    content = Column(Text)  # Полный текст документа
    content_uz = Column(Text)  # Текст на узбекском
    content_ru = Column(Text)  # Текст на русском
    status = Column(String, index=True)  # Статус: Amaldagi (Действующий), O'z kuchini yo'qotgan и т.д.
    adoption_date = Column(DateTime)  # Дата принятия
    effective_date = Column(DateTime)  # Дата вступления в силу
    expiration_date = Column(DateTime, nullable=True)  # Дата утраты силы
    registration_number = Column(String, index=True)  # Регистрационный номер в Адлие
    organ = Column(String)  # Орган, принявший документ
    url = Column(String)  # URL на lex.uz
    lex_uz_id = Column(String, unique=True, index=True)  # ID документа на lex.uz
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Индексы для полнотекстового поиска
    # Убрали индекс на content из-за ограничений PostgreSQL на размер индексов
    __table_args__ = (
        # Index('idx_laws_title_search', 'title'),  # Убрали из-за больших размеров
        # Index('idx_laws_content_search', 'content'),  # Убрали - content слишком большой для индекса
    )


# Create tables
def init_db():
    Base.metadata.create_all(bind=engine)


# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

