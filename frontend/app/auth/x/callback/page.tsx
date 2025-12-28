'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useChatStore } from '@/store/useChatStore';
import { authApi } from '@/lib/api';

export default function XCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useChatStore();

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const error = searchParams.get('error');
      
      if (error) {
        router.push('/register?error=x_auth_failed');
        return;
      }

      if (!code) {
        router.push('/register?error=x_auth_failed');
        return;
      }

      // Проверяем state
      const savedState = sessionStorage.getItem('x_oauth_state');
      if (state !== savedState) {
        router.push('/register?error=x_auth_failed');
        return;
      }

      try {
        // Отправляем код на бэкенд для обмена на токен
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/auth/x/callback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, state }),
        });

        if (response.ok) {
          const data = await response.json();
          localStorage.setItem('token', data.token);
          setUser(data.user);
          sessionStorage.removeItem('x_oauth_state');
          router.push('/');
        } else {
          router.push('/register?error=x_auth_failed');
        }
      } catch (error: any) {
        console.error('X callback error:', error);
        router.push('/register?error=x_auth_failed');
      }
    };

    handleCallback();
  }, [searchParams, router, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-600">Обработка входа через X...</p>
      </div>
    </div>
  );
}

