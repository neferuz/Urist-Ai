# Urist

Умный помощник для решения ваших задач, построенный на Next.js.

## Структура проекта

```
app/                      # Маршруты Next.js (App Router)
├── layout.tsx            # Главный layout
├── page.tsx              # Главная страница
├── (auth)/               # Группа маршрутов для аутентификации
│   ├── login/
│   ├── register/
│   └── forgot-password/
├── dashboard/            # Защищённая зона
├── about/
└── privacy/

components/
├── ui/                   # Базовые UI-компоненты
├── auth/                 # Компоненты для входа/регистрации
├── Chat/                 # Компоненты чата
└── layout/               # Header, Footer, ThemeToggle

lib/                      # Утилиты и API
├── api.ts
├── auth.ts
└── utils.ts

store/                    # Zustand store
└── useChatStore.ts

types/                    # TypeScript типы
└── index.ts
```

## Установка

```bash
npm install
```

## Запуск

```bash
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000) в браузере.

## Сборка

```bash
npm run build
npm start
```

## Технологии

- **Next.js 14** - React фреймворк с App Router
- **TypeScript** - Типизация
- **Tailwind CSS** - Стилизация
- **Zustand** - Управление состоянием
- **Lucide React** - Иконки
- **JWT** - Аутентификация
- **bcryptjs** - Хеширование паролей

## Особенности

- ✅ Аутентификация (вход, регистрация, восстановление пароля)
- ✅ Защищённые маршруты
- ✅ Чат интерфейс
- ✅ История сообщений
- ✅ Тёмная тема
- ✅ Адаптивный дизайн
- ✅ Backend API (Next.js API Routes)
- ✅ JWT аутентификация
- ✅ Хеширование паролей

## Backend API

Проект включает полноценный бэкенд на Next.js API Routes:

### API Endpoints

**Аутентификация:**
- `POST /api/auth/login` - Вход
- `POST /api/auth/register` - Регистрация
- `POST /api/auth/logout` - Выход
- `GET /api/auth/me` - Текущий пользователь

**Чат:**
- `POST /api/chat/message` - Отправить сообщение
- `GET /api/chat/chats` - Получить все чаты
- `POST /api/chat/create` - Создать новый чат
- `GET /api/chat/[chatId]` - Получить чат
- `DELETE /api/chat/[chatId]` - Удалить чат

### Тестовые данные

Для тестирования создан тестовый пользователь:
- Email: `notferuz@gmail.com`
- Пароль: `1234567f`

### Хранилище данных

В данный момент используется in-memory хранилище (данные теряются при перезапуске сервера). Для продакшена рекомендуется использовать реальную БД (PostgreSQL, MongoDB и т.д.).

## TODO

- [ ] Интеграция с реальной БД
- [ ] Реализация поиска
- [ ] Интеграция с AI API (OpenAI, Anthropic и т.д.)
- [ ] Экспорт истории чатов

