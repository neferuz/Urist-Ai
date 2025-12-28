# Urist Backend

FastAPI бэкенд для проекта Urist с PostgreSQL базой данных.

## Установка

### 1. Установите PostgreSQL

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Ubuntu/Debian:**
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Скачайте и установите с [официального сайта](https://www.postgresql.org/download/windows/)

### 2. Создайте базу данных

```bash
# Войдите в PostgreSQL
psql -U postgres

# Создайте базу данных
CREATE DATABASE urist;

# Выйдите
\q
```

Или используйте SQL скрипт:
```bash
psql -U postgres -f init_db.sql
```

### 3. Установите зависимости Python

```bash
# Создайте виртуальное окружение
python -m venv venv

# Активируйте виртуальное окружение
# На macOS/Linux:
source venv/bin/activate
# На Windows:
venv\Scripts\activate

# Установите зависимости
pip install -r requirements.txt
```

### 4. Настройте переменные окружения

Создайте файл `.env` в папке `backend/`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/urist
SECRET_KEY=your-secret-key-change-in-production
```

**Важно:** Измените пароль и имя пользователя PostgreSQL на свои!

## Запуск

```bash
# Убедитесь, что виртуальное окружение активировано
source venv/bin/activate

# Запустите сервер
uvicorn main:app --reload --port 8000
```

API будет доступен на:
- http://localhost:8000
- Документация: http://localhost:8000/docs
- Альтернативная документация: http://localhost:8000/redoc

## Структура базы данных

### Таблицы:

1. **users** - Пользователи
   - id (VARCHAR, PRIMARY KEY)
   - email (VARCHAR, UNIQUE)
   - name (VARCHAR)
   - avatar (VARCHAR, nullable)
   - password_hash (VARCHAR)
   - created_at (TIMESTAMP)

2. **chats** - Чаты
   - id (VARCHAR, PRIMARY KEY)
   - user_id (VARCHAR, FOREIGN KEY -> users.id)
   - title (VARCHAR)
   - created_at (TIMESTAMP)
   - updated_at (TIMESTAMP)

3. **messages** - Сообщения
   - id (VARCHAR, PRIMARY KEY)
   - chat_id (VARCHAR, FOREIGN KEY -> chats.id)
   - content (TEXT)
   - role (VARCHAR) - 'user' или 'assistant'
   - user_id (VARCHAR, FOREIGN KEY -> users.id, nullable)
   - timestamp (TIMESTAMP)

## API Endpoints

### Аутентификация
- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход
- `GET /api/auth/me` - Текущий пользователь
- `POST /api/auth/logout` - Выход

### Чат
- `POST /api/chat/message` - Отправить сообщение
- `GET /api/chat/chats` - Получить все чаты
- `POST /api/chat/create` - Создать чат
- `GET /api/chat/{chatId}` - Получить чат
- `DELETE /api/chat/{chatId}` - Удалить чат

## Тестовые данные

При первом запуске автоматически создается тестовый пользователь:
- Email: `notferuz@gmail.com`
- Пароль: `1234567f`

## Миграции

Таблицы создаются автоматически при первом запуске через SQLAlchemy.

Для более сложных миграций можно использовать Alembic:
```bash
alembic init alembic
alembic revision --autogenerate -m "Initial migration"
alembic upgrade head
```

## Примечания

- CORS настроен для `http://localhost:3000` и `http://localhost:3001`
- Пароли хешируются с помощью bcrypt
- JWT токены используются для аутентификации
- Все данные сохраняются в PostgreSQL
