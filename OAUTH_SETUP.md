# Настройка OAuth для Urist

Этот документ описывает, как настроить OAuth для входа через Google, Apple и X (Twitter).

## Google OAuth

1. Перейдите в [Google Cloud Console](https://console.cloud.google.com/)
2. Создайте новый проект или выберите существующий
3. Включите **Google+ API** и **Google Identity Platform**
4. Перейдите в **Credentials** → **Create Credentials** → **OAuth client ID**
5. Выберите тип приложения: **Web application**
6. Добавьте **Authorized JavaScript origins**:
   - `http://localhost:3000` (для разработки)
   - `https://yourdomain.com` (для продакшена)
7. Добавьте **Authorized redirect URIs**:
   - `http://localhost:3000/auth/google/callback` (для разработки)
   - `https://yourdomain.com/auth/google/callback` (для продакшена)
8. Скопируйте **Client ID** и добавьте в `.env.local`:
   ```
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   ```

## Apple Sign In

1. Зарегистрируйтесь в [Apple Developer](https://developer.apple.com/)
2. Создайте **App ID** и включите **Sign In with Apple**
3. Создайте **Service ID** для веб-приложения
4. Настройте домены и redirect URIs:
   - `http://localhost:3000/auth/apple/callback` (для разработки)
   - `https://yourdomain.com/auth/apple/callback` (для продакшена)
5. Создайте **Key** для Sign In with Apple
6. Добавьте в `.env.local`:
   ```
   NEXT_PUBLIC_APPLE_CLIENT_ID=your-apple-service-id
   APPLE_TEAM_ID=your-team-id
   APPLE_KEY_ID=your-key-id
   APPLE_PRIVATE_KEY=your-private-key
   ```

## X (Twitter) OAuth 2.0

1. Перейдите в [Twitter Developer Portal](https://developer.twitter.com/)
2. Создайте новое приложение
3. В настройках приложения включите **OAuth 2.0**
4. Добавьте **Callback URI**:
   - `http://localhost:3000/auth/x/callback` (для разработки)
   - `https://yourdomain.com/auth/x/callback` (для продакшена)
5. Скопируйте **Client ID** и **Client Secret**
6. Добавьте в `.env.local`:
   ```
   NEXT_PUBLIC_X_CLIENT_ID=your-twitter-client-id
   X_CLIENT_SECRET=your-twitter-client-secret
   ```

## Настройка бэкенда

Добавьте в `backend/.env`:
```
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
APPLE_CLIENT_ID=your-apple-service-id
APPLE_TEAM_ID=your-team-id
APPLE_KEY_ID=your-key-id
APPLE_PRIVATE_KEY=your-private-key
X_CLIENT_ID=your-twitter-client-id
X_CLIENT_SECRET=your-twitter-client-secret
```

## Примечания

- Для локальной разработки используйте `http://localhost:3000`
- Для продакшена используйте ваш домен с HTTPS
- Не коммитьте `.env` и `.env.local` файлы в Git
- Все OAuth credentials должны храниться в безопасном месте

