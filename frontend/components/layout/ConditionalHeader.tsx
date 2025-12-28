'use client';

import { usePathname } from 'next/navigation';
import { Header } from './Header';
import { useChatStore } from '@/store/useChatStore';
import { useState, useEffect } from 'react';

export const ConditionalHeader = () => {
  const pathname = usePathname();
  const { user, messages } = useChatStore();
  const [hasInputText, setHasInputText] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const isAuthPage = pathname?.startsWith('/login') || 
                     pathname?.startsWith('/register') || 
                     pathname?.startsWith('/forgot-password');

  // Убеждаемся, что компонент загружен на клиенте
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Ждем загрузки состояния из Zustand persist
  useEffect(() => {
    if (!isMounted) return;
    
    // Проверяем наличие токена и даем время Zustand загрузить состояние
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      // Если есть токен, ждем загрузки состояния пользователя
      if (token) {
        // Проверяем, загрузился ли user из store
        const checkUser = setInterval(() => {
          const storedUser = localStorage.getItem('chat-storage');
          if (storedUser) {
            try {
              const parsed = JSON.parse(storedUser);
              if (parsed.state?.user) {
                setIsHydrated(true);
                clearInterval(checkUser);
              }
            } catch (e) {
              // Игнорируем ошибки парсинга
            }
          }
        }, 50);
        
        // Останавливаем проверку через 500ms
        setTimeout(() => {
          clearInterval(checkUser);
          setIsHydrated(true);
        }, 500);
      } else {
        // Если нет токена, сразу показываем хедер
        setIsHydrated(true);
      }
    }
  }, [isMounted, user]);

  // Слушаем изменения в инпуте через событие
  useEffect(() => {
    if (!isMounted) return;

    const handleInputChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setHasInputText(customEvent.detail.hasText || false);
      }
    };

    window.addEventListener('inputTextChange', handleInputChange);
    return () => {
      window.removeEventListener('inputTextChange', handleInputChange);
    };
  }, [isMounted]);

  // Не показываем хедер на страницах авторизации
  if (isAuthPage) {
    return null;
  }

  // Не показываем хедер на dashboard (там свой мобильный header)
  if (pathname?.startsWith('/dashboard')) {
    return null;
  }

  // Не показываем хедер на главной странице, если пользователь авторизован (там будет сайдбар)
  if (pathname === '/' && isHydrated && user) {
    return null;
  }

  // Не показываем хедер пока не загрузилось состояние
  if (!isMounted || !isHydrated) {
    return null;
  }
  
  return <Header hasInputText={hasInputText} />;
};

