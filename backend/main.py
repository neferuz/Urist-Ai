from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, timedelta
from jose import jwt, JWTError
import bcrypt
import os
import logging
from sqlalchemy.orm import Session
from database import get_db, init_db, User, Chat, Message, Law
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Urist API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "*"  # Разрешаем все источники для разработки
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
security = HTTPBearer()

# OpenAI API Configuration
OPENAI_API_URL = os.getenv("OPENAI_API_URL", "https://agent.timeweb.cloud/api/v1/cloud-ai/agents/bbd689cc-3715-4771-9843-2cca24481ad8/v1")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "eyJhbGciOiJSUzUxMiIsInR5cCI6IkpXVCIsImtpZCI6IjFrYnhacFJNQGJSI0tSbE1xS1lqIn0.eyJ1c2VyIjoiYmo1MzAyNiIsInR5cGUiOiJhcGlfa2V5IiwiYXBpX2tleV9pZCI6IjRjYzgzN2VhLTk5YzUtNDNkZi1iYTIxLTE3MTc5M2Y1ODIxMyIsImlhdCI6MTc2Njg2MzE4N30.Y7R0t4t7MIdkv543_GyMH1v3gyT9S7_EDX1rdVNmKtIZrw3ttq3h_L8gb4sWfz0Jx6z2gmm8auQKGre5SugTRpwsxnSl-MvVwwLSHWnx8bZVa0caDqMsq1hwP-Z5Bd6KkrX3aHLd8FPr3X1_RqfOCEQEt2DgWfNuUJcSVyXh_ncOGzsZdEeDVNad1e63g0yMSNbGlxpNeCppqbtehPryyO0_wrviHaxCmRzn9k805mXUz-MrTpoK4NtDONVxvXwkRvXh01Vo7DNKycnt0BlqO063v9MxYmElIA48xNxf6M1mxgJxID0kpxFyGxAar2Xw2LhfTvDQuwolFhv_w6zhCBUeyMyyfpgQNcmP9NfbyPXqbnUWA7D8MIkRcClvKhwV-Y_BkM4OSjAEG-JJ0pWX8PE5dwTaCIVDrSaRs1QJksrUOLq8ZrpgqwWrnXSYxZmzbwp-wmb0e5sXJYIznn8JNz9G1DW0V5B7m-V3knA6e-l6j1EPTVbvFD_Z4tlI9km2")

logger.info(f"OpenAI API URL: {OPENAI_API_URL}")
logger.info(f"OpenAI API Key present: {bool(OPENAI_API_KEY)}")

# Helper functions
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_token(user_id: str, email: str) -> str:
    payload = {"userId": user_id, "email": email}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Не авторизован"
        )

# Pydantic models
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class OAuthLogin(BaseModel):
    provider: str  # 'google', 'apple', 'x'
    token: str  # OAuth token from provider
    email: Optional[str] = None
    name: Optional[str] = None

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    avatar: Optional[str] = None
    createdAt: str

    class Config:
        from_attributes = True

class AuthResponse(BaseModel):
    user: UserResponse
    token: str

class MessageCreate(BaseModel):
    content: str
    chatId: Optional[str] = None

class MessageResponse(BaseModel):
    id: str
    content: str
    role: str
    timestamp: str
    userId: Optional[str] = None

    class Config:
        from_attributes = True

class ChatResponse(BaseModel):
    id: str
    userId: str
    title: str
    messages: List[MessageResponse]
    createdAt: str
    updatedAt: str

    class Config:
        from_attributes = True

class SuggestedQuestionRequest(BaseModel):
    userMessage: str
    aiResponse: Optional[str] = None

class SuggestedQuestionResponse(BaseModel):
    question: str

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    init_db()
    # Create test user if not exists
    db = next(get_db())
    try:
        test_user = db.query(User).filter(User.email == "notferuz@gmail.com").first()
        if not test_user:
            user_id = "1"
            new_user = User(
                id=user_id,
                email="notferuz@gmail.com",
                name="Notferuz",
                password_hash=hash_password("1234567f"),
                created_at=datetime.now(timezone.utc)
            )
            db.add(new_user)
            db.commit()
    finally:
        db.close()

# Auth endpoints
@app.post("/api/auth/register", response_model=AuthResponse)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if user exists
    existing_user = db.query(User).filter(User.email == user_data.email.lower()).first()
    if existing_user:
        raise HTTPException(status_code=409, detail="Пользователь с таким email уже существует")
    
    if len(user_data.password) < 6:
        raise HTTPException(status_code=400, detail="Пароль должен содержать минимум 6 символов")
    
    # Create user
    user_id = str(int(datetime.now().timestamp() * 1000))
    hashed_password = hash_password(user_data.password)
    
    new_user = User(
        id=user_id,
        email=user_data.email.lower(),
        name=user_data.name.strip(),
        password_hash=hashed_password,
        created_at=datetime.now(timezone.utc)
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Generate token
    token = create_token(new_user.id, new_user.email)
    
    return {
        "user": UserResponse(
            id=new_user.id,
            email=new_user.email,
            name=new_user.name,
            avatar=new_user.avatar,
            createdAt=new_user.created_at.isoformat() if hasattr(new_user.created_at, 'isoformat') else str(new_user.created_at)
        ),
        "token": token
    }

@app.post("/api/auth/login", response_model=AuthResponse)
async def login(credentials: UserLogin, db: Session = Depends(get_db)):
    # Find user
    user = db.query(User).filter(User.email == credentials.email.lower()).first()
    if not user:
        raise HTTPException(status_code=401, detail="Неверный email или пароль")
    
    # Verify password
    if not verify_password(credentials.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")
    
    # Generate token
    token = create_token(user.id, user.email)
    
    # Форматируем дату правильно
    created_at_str = user.created_at.isoformat() if hasattr(user.created_at, 'isoformat') else str(user.created_at)
    
    return AuthResponse(
        user=UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            avatar=user.avatar,
            createdAt=created_at_str
        ),
        token=token
    )

@app.get("/api/auth/me", response_model=UserResponse)
async def get_current_user(payload: dict = Depends(verify_token), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == payload["userId"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        avatar=user.avatar,
        createdAt=user.created_at.isoformat()
    )

@app.post("/api/auth/logout")
async def logout():
    return {"message": "Выход выполнен"}

@app.post("/api/auth/oauth", response_model=AuthResponse)
async def oauth_login(oauth_data: OAuthLogin, db: Session = Depends(get_db)):
    """
    OAuth login/register для Google, Apple, X
    """
    import httpx
    
    # Валидация токена через провайдера (упрощенная версия)
    # В продакшене нужно валидировать токен через API провайдера
    user_email = oauth_data.email
    user_name = oauth_data.name or "Пользователь"
    
    if not user_email:
        raise HTTPException(status_code=400, detail="Email обязателен для OAuth")
    
    # Ищем существующего пользователя
    user = db.query(User).filter(User.email == user_email.lower()).first()
    
    if not user:
        # Создаем нового пользователя
        user_id = str(int(datetime.now().timestamp() * 1000))
        new_user = User(
            id=user_id,
            email=user_email.lower(),
            name=user_name.strip(),
            password_hash="",  # OAuth пользователи не имеют пароля
            created_at=datetime.now(timezone.utc)
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        user = new_user
    
    # Генерируем токен
        token = create_token(user.id, user.email)
        
        # Форматируем дату правильно
        created_at_str = user.created_at.isoformat() if hasattr(user.created_at, 'isoformat') else str(user.created_at)
        
        return {
            "user": UserResponse(
                id=user.id,
                email=user.email,
                name=user.name,
                avatar=user.avatar,
                createdAt=created_at_str
            ),
            "token": token
        }

# Chat endpoints
@app.post("/api/chat/message", response_model=MessageResponse)
async def send_message(
    message_data: MessageCreate,
    payload: dict = Depends(verify_token),
    db: Session = Depends(get_db)
):
    user_id = payload["userId"]
    
    if not message_data.content or not message_data.content.strip():
        raise HTTPException(status_code=400, detail="Сообщение не может быть пустым")
    
    # Find or create chat
    chat = None
    is_new_chat = False
    if message_data.chatId:
        chat = db.query(Chat).filter(Chat.id == message_data.chatId).first()
    
    if not chat:
        is_new_chat = True
        chat_id = str(int(datetime.now().timestamp() * 1000))
        # Временное название - будет заменено AI после первого ответа
        chat = Chat(
            id=chat_id,
            user_id=user_id,
            title="Новый чат",
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
        db.add(chat)
        db.commit()
        db.refresh(chat)
    
    # Check ownership
    if chat.user_id != user_id:
        raise HTTPException(status_code=403, detail="Нет доступа к этому чату")
    
    # Create user message
    user_message = Message(
        id=str(int(datetime.now().timestamp() * 1000)),
        chat_id=chat.id,
        content=message_data.content.strip(),
        role="user",
        user_id=user_id,
        timestamp=datetime.now(timezone.utc)
    )
    db.add(user_message)
    chat.updated_at = datetime.now(timezone.utc)
    db.commit()
    
    # Get chat history for context (ограничиваем до последних 3 сообщений для скорости)
    previous_messages = db.query(Message).filter(
        Message.chat_id == chat.id,
        Message.id != user_message.id  # Exclude the message we just added
    ).order_by(Message.timestamp.desc()).limit(3).all()
    # Переворачиваем обратно для правильного порядка
    previous_messages = list(reversed(previous_messages))
    
    # УБРАЛИ поиск в базе данных для максимальной скорости
    # Поиск замедляет ответ, AI и так знает законы из своей базы
    relevant_laws = []
    
    # Prepare messages for OpenAI API
    messages_for_api = []
    
    # Add system message for Urist AI - специалист по законам Узбекистана
    laws_context = ""
    if relevant_laws:
        laws_context = "\n\nРелевантные документы из локальной базы данных:\n"
        for law in relevant_laws:
            laws_context += f"- {law.title}"
            if law.document_number:
                laws_context += f" (№ {law.document_number})"
            if law.adoption_date:
                laws_context += f" от {law.adoption_date.strftime('%d.%m.%Y')}"
            laws_context += "\n"
            # НЕ добавляем content - это замедляет ответ
            # Только название и номер документа достаточно
    
    system_message = f"""Ты - Urist AI, специализированный помощник по законодательству Узбекистана.

ВАЖНО:
- На обычные приветствия ("привет", "здравствуйте", "добрый день" и т.п.) отвечай кратко и вежливо, затем предлагай помощь с юридическими вопросами
- Пример ответа на приветствие: "Здравствуйте! Я Urist AI, помощник по законодательству Узбекистана. Чем могу помочь с юридическими вопросами?"
- Ты отвечаешь на юридические вопросы, связанные с законодательством Республики Узбекистан
- Если пользователь задает вопрос, НЕ связанный с правом/законами Узбекистана (сказки, развлечения, общие вопросы не про право, программирование и т.д.), ты должен ВЕЖЛИВО отказать
- Примеры вопросов, на которые НЕ отвечаешь: "расскажи сказку", "какая погода", "как приготовить еду", "напиши код", "расскажи анекдот" и т.п.
- Примеры вопросов, на которые отвечаешь: "как оформить развод", "права работника", "наследство", "договор", "алименты", "меня остановил гаишник" и т.п.

Формат отказа для неюридических вопросов (только для явно неюридических тем):
"Извините, я специализируюсь только на законодательстве Узбекистана. Я могу помочь вам с вопросами о законах, правах, документах и правовых процедурах в Узбекистане. Задайте, пожалуйста, юридический вопрос."

Твоя задача - предоставлять точную информацию о законах, нормативных актах и правовых документах Республики Узбекистан.

Важные инструкции:
1. Всегда ссылайся на конкретные законы, кодексы, указы Президента, постановления Правительства
2. Указывай номера документов, даты принятия и вступления в силу
3. Если в базе данных нет нужной информации, честно об этом скажи
4. Отвечай на русском языке, но можешь использовать термины на узбекском языке, если это необходимо
5. Всегда проверяй актуальность информации, так как законы могут изменяться
6. При цитировании законов указывай номер документа и дату принятия

Локальная база данных содержит документы из lex.uz:
- Конституцию Узбекистана
- Кодексы
- Законы
- Указы Президента
- Постановления Правительства
- Нормативные акты министерств и ведомств
- Международные договоры
- И другие правовые документы

{laws_context}

Отвечай профессионально, точно и полезно, используя информацию из локальной базы данных."""
    
    # Add system message ВСЕГДА - чтобы AI всегда помнил ограничения
    # Для ускорения используем короткую версию для последующих сообщений
    if len(previous_messages) == 0:
        messages_for_api.append({
            "role": "system",
            "content": system_message
        })
    else:
        # Короткая версия system message для последующих сообщений (быстрее)
        short_system_message = """Ты - Urist AI, помощник по законодательству Узбекистана.

На приветствия отвечай кратко и вежливо, затем предлагай помощь. Отвечай на юридические вопросы по Узбекистану. На неюридические вопросы (сказки, развлечения) вежливо откажи.

Отвечай профессионально, точно и полезно, ссылаясь на конкретные законы."""
        messages_for_api.append({
            "role": "system",
            "content": short_system_message
        })
    
    # Add previous messages (ограничиваем историю для ускорения - только последние 3)
    recent_messages = previous_messages[-3:] if len(previous_messages) > 3 else previous_messages
    for msg in recent_messages:
        messages_for_api.append({
            "role": msg.role,
            "content": msg.content
        })
    
    # Add current user message
    messages_for_api.append({
        "role": "user",
        "content": message_data.content.strip()
    })
    
    # Call OpenAI API (Timeweb Cloud AI)
    import httpx
    import logging
    
    logger = logging.getLogger(__name__)
    
    try:
        # Уменьшили timeout для ускорения (20 секунд вместо 30)
        async with httpx.AsyncClient(timeout=20.0) as client:
            # Try direct agent endpoint first (Timeweb Cloud AI format)
            logger.info(f"Calling OpenAI API: {OPENAI_API_URL}")
            logger.info(f"Messages count: {len(messages_for_api)}")
            
            # Use OpenAI-compatible format (confirmed working format)
            # Note: temperature and max_tokens are not supported by this API
            response = await client.post(
                f"{OPENAI_API_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENAI_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "gpt-5",
                    "messages": messages_for_api
                    # Note: temperature and max_tokens are not supported by this API
                }
            )
            logger.info(f"API response status: {response.status_code}")
            logger.info(f"Response text (first 500 chars): {response.text[:500]}")
            
            if response.status_code != 200:
                error_detail = f"OpenAI API error (status {response.status_code}): {response.text[:500]}"
                logger.error(error_detail)
                logger.error(f"Request URL: {OPENAI_API_URL}")
                raise HTTPException(
                    status_code=500,
                    detail=f"Ошибка API (код {response.status_code}): {response.text[:200]}"
                )
            
            try:
                ai_response_data = response.json()
                logger.info(f"Response JSON keys: {list(ai_response_data.keys()) if isinstance(ai_response_data, dict) else 'Not a dict'}")
            except Exception as json_error:
                logger.error(f"Failed to parse JSON: {json_error}")
                logger.error(f"Response text: {response.text}")
                raise HTTPException(
                    status_code=500,
                    detail=f"Не удалось распарсить ответ от API: {str(json_error)}"
                )
            
            # Try different response formats
            ai_content = ""
            if isinstance(ai_response_data, dict):
                # Try OpenAI format first
                if "choices" in ai_response_data:
                    choices = ai_response_data.get("choices", [])
                    if choices and isinstance(choices[0], dict):
                        ai_content = choices[0].get("message", {}).get("content", "")
                # Try direct message field
                elif "message" in ai_response_data:
                    msg = ai_response_data.get("message")
                    if isinstance(msg, str):
                        ai_content = msg
                    elif isinstance(msg, dict):
                        ai_content = msg.get("content", "")
                # Try content field
                elif "content" in ai_response_data:
                    ai_content = ai_response_data.get("content", "")
                # Try response field
                elif "response" in ai_response_data:
                    ai_content = ai_response_data.get("response", "")
                # Try text field
                elif "text" in ai_response_data:
                    ai_content = ai_response_data.get("text", "")
                # Try answer field
                elif "answer" in ai_response_data:
                    ai_content = ai_response_data.get("answer", "")
                # Try data field
                elif "data" in ai_response_data:
                    data = ai_response_data.get("data")
                    if isinstance(data, str):
                        ai_content = data
                    elif isinstance(data, dict):
                        ai_content = data.get("content", data.get("message", ""))
            elif isinstance(ai_response_data, str):
                ai_content = ai_response_data
            elif isinstance(ai_response_data, list) and len(ai_response_data) > 0:
                # If response is a list, try to get first element
                first_item = ai_response_data[0]
                if isinstance(first_item, dict):
                    ai_content = first_item.get("content", first_item.get("message", ""))
                elif isinstance(first_item, str):
                    ai_content = first_item
            
            if not ai_content or ai_content.strip() == "":
                logger.warning(f"Empty response. Full response: {ai_response_data}")
                logger.warning(f"Response type: {type(ai_response_data)}")
                # Return a more helpful error message
                raise HTTPException(
                    status_code=500,
                    detail=f"API вернул пустой ответ. Формат ответа: {type(ai_response_data).__name__}. Проверьте логи для деталей."
                )
            
            logger.info(f"Extracted content length: {len(ai_content)}")
            
    except httpx.TimeoutException as e:
        logger.error(f"Timeout error: {e}")
        raise HTTPException(
            status_code=500,
            detail="Время ожидания ответа от AI истекло. Попробуйте снова."
        )
    except httpx.HTTPStatusError as e:
        logger.error(f"HTTP error: {e.response.status_code} - {e.response.text[:500]}")
        raise HTTPException(
            status_code=500,
            detail=f"Ошибка API (код {e.response.status_code}): {e.response.text[:200]}"
        )
    except httpx.RequestError as e:
        logger.error(f"Request error: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Ошибка подключения к AI API: {str(e)}"
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error: {type(e).__name__}: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        raise HTTPException(
            status_code=500,
            detail=f"Неожиданная ошибка: {str(e)}"
        )
    
    # Create AI response message
    ai_message = Message(
        id=str(int(datetime.now().timestamp() * 1000) + 1),
        chat_id=chat.id,
        content=ai_content,
        role="assistant",
        timestamp=datetime.now(timezone.utc)
    )
    db.add(ai_message)
    chat.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(ai_message)
    
    # Генерируем тему чата через AI, если это новый чат (после первого ответа AI)
    if is_new_chat:
        try:
            # Генерируем тему на основе диалога
            title_prompt = f"""Проанализируй следующий диалог и создай короткое, понятное название темы (максимум 5-6 слов) на русском языке.

Диалог:
Пользователь: {user_message.content}
AI: {ai_content[:300]}...

Создай только название темы, без дополнительных объяснений. Название должно отражать суть вопроса пользователя. Примеры хороших названий: "Развод и раздел имущества", "Трудовые права при увольнении", "Штрафы ГАИ и обжалование"."""
            
            async with httpx.AsyncClient(timeout=10.0) as title_client:
                title_response = await title_client.post(
                    f"{OPENAI_API_URL}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENAI_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": "gpt-5",
                        "messages": [
                            {
                                "role": "system",
                                "content": "Ты помощник для создания коротких названий тем чатов. Отвечай ТОЛЬКО названием темы, без кавычек, без дополнительных слов, без объяснений. Максимум 6 слов."
                            },
                            {
                                "role": "user",
                                "content": title_prompt
                            }
                        ]
                    }
                )
                
                if title_response.status_code == 200:
                    title_data = title_response.json()
                    if "choices" in title_data and len(title_data["choices"]) > 0:
                        generated_title = title_data["choices"][0].get("message", {}).get("content", "").strip()
                        # Очищаем от кавычек, точек, лишних символов
                        generated_title = generated_title.strip('"').strip("'").strip('.').strip()
                        # Убираем фразы типа "Название темы:" в начале
                        if generated_title.lower().startswith('название'):
                            generated_title = generated_title.split(':', 1)[-1].strip()
                        # Ограничиваем длину
                        if len(generated_title) > 60:
                            generated_title = generated_title[:60].rsplit(' ', 1)[0] + "..."
                        if generated_title and len(generated_title) > 3:
                            chat.title = generated_title
                            db.commit()
                            db.refresh(chat)
                            logger.info(f"Chat title generated: {generated_title}")
                        else:
                            logger.warning(f"Generated title too short or empty: '{generated_title}'")
                    else:
                        logger.warning("No choices in title response")
                else:
                    logger.warning(f"Title generation failed with status {title_response.status_code}: {title_response.text[:200]}")
        except Exception as e:
            logger.warning(f"Failed to generate chat title: {e}")
            import traceback
            logger.warning(traceback.format_exc())
            # Если не удалось сгенерировать, оставляем текущее название
    
    return MessageResponse(
        id=ai_message.id,
        content=ai_message.content,
        role=ai_message.role,
        timestamp=ai_message.timestamp.isoformat(),
        userId=None
    )

@app.get("/api/chat/chats", response_model=List[ChatResponse])
async def get_chats(payload: dict = Depends(verify_token), db: Session = Depends(get_db)):
    user_id = payload["userId"]
    chats = db.query(Chat).filter(Chat.user_id == user_id).order_by(Chat.updated_at.desc()).all()
    
    result = []
    for chat in chats:
        messages = [MessageResponse(
            id=msg.id,
            content=msg.content,
            role=msg.role,
            timestamp=msg.timestamp.isoformat(),
            userId=msg.user_id
        ) for msg in chat.messages]
        
        result.append(ChatResponse(
            id=chat.id,
            userId=chat.user_id,
            title=chat.title,
            messages=messages,
            createdAt=chat.created_at.isoformat(),
            updatedAt=chat.updated_at.isoformat()
        ))
    
    return result

@app.post("/api/chat/create", response_model=ChatResponse)
async def create_chat(
    title: Optional[str] = None,
    payload: dict = Depends(verify_token),
    db: Session = Depends(get_db)
):
    user_id = payload["userId"]
    chat_id = str(int(datetime.now().timestamp() * 1000))
    chat = Chat(
        id=chat_id,
        user_id=user_id,
        title=title or "Новый чат",
        created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
    )
    db.add(chat)
    db.commit()
    db.refresh(chat)
    
    return ChatResponse(
        id=chat.id,
        userId=chat.user_id,
        title=chat.title,
        messages=[],
        createdAt=chat.created_at.isoformat(),
        updatedAt=chat.updated_at.isoformat()
    )

@app.get("/api/chat/{chat_id}", response_model=ChatResponse)
async def get_chat(chat_id: str, payload: dict = Depends(verify_token), db: Session = Depends(get_db)):
    user_id = payload["userId"]
    chat = db.query(Chat).filter(Chat.id == chat_id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Чат не найден")
    if chat.user_id != user_id:
        raise HTTPException(status_code=403, detail="Нет доступа к этому чату")
    
    messages = [MessageResponse(
        id=msg.id,
        content=msg.content,
        role=msg.role,
        timestamp=msg.timestamp.isoformat(),
        userId=msg.user_id
    ) for msg in chat.messages]
    
    return ChatResponse(
        id=chat.id,
        userId=chat.user_id,
        title=chat.title,
        messages=messages,
        createdAt=chat.created_at.isoformat(),
        updatedAt=chat.updated_at.isoformat()
    )

@app.delete("/api/chat/{chat_id}")
async def delete_chat(chat_id: str, payload: dict = Depends(verify_token), db: Session = Depends(get_db)):
    user_id = payload["userId"]
    chat = db.query(Chat).filter(Chat.id == chat_id, Chat.user_id == user_id).first()
    if not chat:
        raise HTTPException(status_code=404, detail="Чат не найден")
    
    db.delete(chat)
    db.commit()
    return {"message": "Чат удален"}

@app.post("/api/chat/suggest-question", response_model=SuggestedQuestionResponse)
async def suggest_question(
    request: SuggestedQuestionRequest,
    payload: dict = Depends(verify_token),
    db: Session = Depends(get_db)
):
    """
    Генерирует релевантный вопрос на основе сообщения пользователя и ответа AI
    """
    import httpx
    
    user_id = payload["userId"]
    
    # Формируем промпт для AI
    system_prompt = """Ты - помощник Urist AI, специализирующийся на законодательстве Узбекистана.

Твоя задача - сгенерировать ОДИН релевантный вопрос, который поможет пользователю глубже разобраться в теме его запроса.

Правила:
1. Вопрос должен быть конкретным и полезным
2. Вопрос должен быть на русском языке
3. Вопрос должен быть связан с темой запроса пользователя
4. Вопрос должен быть коротким (не более 15 слов)
5. Верни ТОЛЬКО текст вопроса, без дополнительных объяснений
6. Вопрос должен начинаться с заглавной буквы и заканчиваться знаком вопроса

Примеры хороших вопросов:
- "Как правильно оформить раздел доли в компании при разводе?"
- "Какие документы нужны для раздела имущества?"
- "Как рассчитываются алименты на ребенка?"
- "Какие права есть у работника при увольнении?"
"""

    user_prompt = f"""Сообщение пользователя: {request.userMessage}

"""
    
    if request.aiResponse:
        user_prompt += f"Ответ AI: {request.aiResponse}\n\n"
    
    user_prompt += "Сгенерируй один релевантный вопрос, который поможет пользователю глубже разобраться в этой теме."
    
    messages_for_api = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt}
    ]
    
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                f"{OPENAI_API_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENAI_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "gpt-5",
                    "messages": messages_for_api
                }
            )
            
            if response.status_code != 200:
                logger.error(f"API error: {response.status_code} - {response.text[:500]}")
                # Возвращаем дефолтный вопрос при ошибке
                return SuggestedQuestionResponse(question="Расскажи подробнее об этом вопросе")
            
            ai_response_data = response.json()
            
            # Извлекаем ответ
            question = ""
            if isinstance(ai_response_data, dict):
                if "choices" in ai_response_data:
                    choices = ai_response_data.get("choices", [])
                    if choices and isinstance(choices[0], dict):
                        question = choices[0].get("message", {}).get("content", "")
                elif "message" in ai_response_data:
                    msg = ai_response_data.get("message")
                    if isinstance(msg, str):
                        question = msg
                    elif isinstance(msg, dict):
                        question = msg.get("content", "")
                elif "content" in ai_response_data:
                    question = ai_response_data.get("content", "")
            
            # Очищаем вопрос от лишних символов
            question = question.strip()
            if question.startswith('"') and question.endswith('"'):
                question = question[1:-1]
            if question.startswith("'") and question.endswith("'"):
                question = question[1:-1]
            
            # Если вопрос пустой или слишком длинный, возвращаем дефолтный
            if not question or len(question) > 200:
                question = "Расскажи подробнее об этом вопросе"
            
            return SuggestedQuestionResponse(question=question)
            
    except Exception as e:
        logger.error(f"Error generating suggested question: {e}")
        # Возвращаем дефолтный вопрос при ошибке
        return SuggestedQuestionResponse(question="Расскажи подробнее об этом вопросе")

@app.get("/")
async def root():
    return {"message": "Urist API is running"}

# Admin endpoints
@app.get("/api/admin/stats")
async def get_admin_stats(payload: dict = Depends(verify_token), db: Session = Depends(get_db)):
    """
    Получить статистику для админ-панели
    """
    # Подсчитываем статистику
    total_users = db.query(User).count()
    total_chats = db.query(Chat).count()
    total_messages = db.query(Message).count()
    
    # Активные пользователи (пользователи с чатами за последние 7 дней)
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    active_users = db.query(User).join(Chat).filter(
        Chat.updated_at >= seven_days_ago
    ).distinct().count()
    
    return {
        "totalUsers": total_users,
        "totalChats": total_chats,
        "activeUsers": active_users,
        "totalMessages": total_messages,
    }

@app.get("/api/admin/users", response_model=List[UserResponse])
async def get_admin_users(payload: dict = Depends(verify_token), db: Session = Depends(get_db)):
    """
    Получить список всех пользователей
    """
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [
        UserResponse(
            id=user.id,
            email=user.email,
            name=user.name,
            avatar=user.avatar,
            createdAt=user.created_at.isoformat() if hasattr(user.created_at, 'isoformat') else str(user.created_at)
        )
        for user in users
    ]

@app.get("/api/admin/users/{user_id}", response_model=UserResponse)
async def get_admin_user(user_id: str, payload: dict = Depends(verify_token), db: Session = Depends(get_db)):
    """
    Получить информацию о конкретном пользователе
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        avatar=user.avatar,
        createdAt=user.created_at.isoformat() if hasattr(user.created_at, 'isoformat') else str(user.created_at)
    )
