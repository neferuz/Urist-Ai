'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useChatStore } from '@/store/useChatStore';
import { authApi } from '@/lib/api';

export const RegisterForm: React.FC = () => {
  const router = useRouter();
  const { user, setUser } = useChatStore();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChecking, setIsChecking] = useState(true);

  // Редирект если уже авторизован
  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('token');
      if (token || user) {
        router.push('/');
      } else {
        setIsChecking(false);
      }
    };
    
    checkAuth();
  }, [user, router]);

  // Показываем загрузку пока проверяем авторизацию
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Загрузка...</p>
        </div>
      </div>
    );
  }

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim()) {
        setError('Все поля обязательны для заполнения');
        setLoading(false);
        return;
      }

      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      const trimmedEmail = email.trim().toLowerCase();
      const trimmedPassword = password.trim();

      console.log('Registering user:', { name: fullName, email: trimmedEmail });
      const response = await authApi.register(fullName, trimmedEmail, trimmedPassword);
      console.log('Registration successful:', response);
      
      localStorage.setItem('token', response.token);
      setUser(response.user);
      window.location.href = '/';
    } catch (err: any) {
      console.error('Register error:', err);
      let errorMessage = 'Ошибка регистрации. Попробуйте снова.';
      
      if (err?.message) {
        errorMessage = err.message;
      } else if (typeof err === 'string') {
        errorMessage = err;
      }
      
      // Если пользователь уже существует, предлагаем войти
      if (errorMessage.includes('уже существует') || errorMessage.includes('already exists')) {
        errorMessage = 'Пользователь с таким email уже существует. Попробуйте войти.';
      }
      
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white overflow-hidden">
      {/* Content */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 overflow-y-auto">
        <div className="w-full max-w-md">
          {/* Logo and Title */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <img
                src="/logo.svg"
                alt="Urist"
                className="w-10 h-10"
              />
              <h1 className="text-3xl font-bold text-gray-900 font-manrope">
                Urist
              </h1>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Создайте свой аккаунт
            </h2>
          </div>

          {/* Register Form */}
          <form onSubmit={handleEmailRegister} className="space-y-4 mb-6 animate-fade-in">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">
                <p>{error}</p>
                {error.includes('уже существует') && (
                  <Link href="/login" className="mt-2 inline-block text-sm font-medium text-red-900 hover:underline">
                    Перейти на страницу входа →
                  </Link>
                )}
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Имя
                </label>
                <input
                  type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                  required
                  placeholder="Ваше имя"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 placeholder:text-gray-400 focus:border-gray-500 text-gray-900"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Фамилия
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                placeholder="Ваша фамилия"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 placeholder:text-gray-400 focus:border-gray-500 text-gray-900"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 placeholder:text-gray-400 focus:border-gray-500 text-gray-900"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Пароль
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent transition-all duration-200 placeholder:text-gray-400 focus:border-gray-500 text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Подтвердите пароль
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                className={`w-full px-4 py-2.5 border rounded-2xl focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200 placeholder:text-gray-400 text-gray-900 ${
                  confirmPassword && password !== confirmPassword
                    ? 'border-red-300 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-gray-500 focus:border-gray-500'
                }`}
              />
              {confirmPassword && password !== confirmPassword && (
                <p className="mt-1 text-sm text-red-600">Пароли не совпадают</p>
              )}
              </div>

              <button
                type="submit"
                disabled={loading}
              className="w-full px-5 py-3 bg-black text-white rounded-2xl hover:bg-gray-900 transition-all duration-200 text-sm font-medium disabled:opacity-50 transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {loading ? 'Регистрация...' : 'Зарегистрироваться'}
              </button>
            </form>

          {/* Sign in link */}
            <p className="text-center text-sm text-gray-600">
              Уже есть аккаунт?{' '}
              <Link href="/login" className="font-medium text-gray-900 hover:underline">
                Войти
              </Link>
            </p>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-6">
        <p className="text-center text-xs text-gray-500">
          Продолжая, вы соглашаетесь с{' '}
          <Link href="/privacy" className="underline hover:text-gray-700">
            Условиями использования
          </Link>
          {' '}и{' '}
          <Link href="/privacy" className="underline hover:text-gray-700">
            Политикой конфиденциальности
          </Link>
          {' '}Urist.
        </p>
      </div>
    </div>
  );
};
