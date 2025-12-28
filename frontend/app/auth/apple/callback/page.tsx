'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useChatStore } from '@/store/useChatStore';
import { authApi } from '@/lib/api';

export default function AppleCallback() {
  const router = useRouter();
  const { setUser } = useChatStore();

  useEffect(() => {
    const handleCallback = async () => {
      // Apple возвращает данные через POST, нужно обработать через бэкенд
      // Пока используем упрощенную версию
      try {
        const code = new URLSearchParams(window.location.search).get('code');
        const idToken = new URLSearchParams(window.location.search).get('id_token');
        
        if (!idToken && !code) {
          router.push('/login?error=apple_auth_failed');
          return;
        }

        // Отправляем на бэкенд для обработки
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/auth/apple/callback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, id_token: idToken }),
        });

        if (response.ok) {
          const data = await response.json();
          localStorage.setItem('token', data.token);
          setUser(data.user);
          router.push('/');
        } else {
          router.push('/login?error=apple_auth_failed');
        }
      } catch (error: any) {
        console.error('Apple callback error:', error);
        router.push('/login?error=apple_auth_failed');
      }
    };

    handleCallback();
  }, [router, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-600">Обработка входа через Apple...</p>
      </div>
    </div>
  );
}

