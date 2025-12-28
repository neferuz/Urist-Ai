'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useChatStore } from '@/store/useChatStore';
import { authApi } from '@/lib/api';

export default function GoogleCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser } = useChatStore();

  useEffect(() => {
    const handleCallback = async () => {
      const credential = searchParams.get('credential');
      
      if (!credential) {
        router.push('/login?error=google_auth_failed');
        return;
      }

      try {
        // Декодируем JWT токен от Google
        const payload = JSON.parse(atob(credential.split('.')[1]));
        const email = payload.email;
        const name = payload.name || payload.given_name || 'Google User';
        
        const response = await authApi.oauth(
          'google',
          credential,
          email,
          name
        );
        
        localStorage.setItem('token', response.token);
        setUser(response.user);
        router.push('/');
      } catch (error: any) {
        console.error('Google callback error:', error);
        router.push('/login?error=google_auth_failed');
      }
    };

    handleCallback();
  }, [searchParams, router, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-600">Обработка входа через Google...</p>
      </div>
    </div>
  );
}

