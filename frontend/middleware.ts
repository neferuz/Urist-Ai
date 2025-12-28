import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Не блокируем /dashboard - ProtectedRoute на клиенте проверит авторизацию
  // Токен хранится в localStorage, который недоступен в middleware
  
  // Redirect authenticated users away from auth pages (если токен в cookies)
  // Но так как токен в localStorage, эта проверка не работает
  // Оставляем только для случая, если токен будет в cookies
  
  return NextResponse.next();
}

export const config = {
  // Убираем /dashboard из matcher - пусть ProtectedRoute обрабатывает
  matcher: ['/login', '/register'],
};

