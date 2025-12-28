'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ChatWindow } from '@/components/Chat/ChatWindow';
import { Sidebar } from '@/components/layout/Sidebar';
import { Message } from '@/types';
import { useChatStore } from '@/store/useChatStore';
import { chatApi } from '@/lib/api';
import { Menu, MoreVertical } from 'lucide-react';
import Avatar from 'boring-avatars';

// Цветовая палитра для аватаров
const AVATAR_COLORS = ["#0a0310", "#49007e", "#ff005b", "#ff7d10", "#ffb238"];

export default function DashboardPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const loadedChatIdRef = useRef<string | null>(null);
  const isLoadingRef = useRef(false);
  const loadChatByIdRef = useRef<((id: string) => Promise<void>) | null>(null);
  const [forceUpdate, setForceUpdate] = useState(0);
  const [isHistoryLoaded, setIsHistoryLoaded] = useState(false);
  const [requestStartTime, setRequestStartTime] = useState<number | undefined>(undefined);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  
  const {
    user,
    currentChat,
    messages,
    addMessage,
    setCurrentChat,
    setMessages,
    setLoading,
    isLoading,
  } = useChatStore();

  // Читаем chatId напрямую из URL при каждом рендере
  const getChatIdFromUrl = () => {
    if (typeof window === 'undefined') return null;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const chatId = urlParams.get('chatId');
      console.log('[getChatIdFromUrl] Reading from URL:', window.location.search, 'Result:', chatId);
      return chatId;
    } catch (e) {
      console.error('[getChatIdFromUrl] Error:', e);
      return null;
    }
  };

  const chatId = getChatIdFromUrl() || searchParams?.get('chatId');
  console.log('[Dashboard Render] chatId from URL:', getChatIdFromUrl(), 'from searchParams:', searchParams?.get('chatId'), 'final:', chatId);
  
  // Определяем функции ДО их использования в useEffect
  const loadChats = useCallback(async () => {
    if (isLoadingRef.current) {
      console.log('Already loading chats, skipping');
      return;
    }
    try {
      console.log('Loading chats list');
      isLoadingRef.current = true;
      const chats = await chatApi.getChats();
      console.log('Chats loaded:', chats.length);
      if (chats.length > 0) {
        setCurrentChat(chats[0]);
        loadedChatIdRef.current = chats[0].id;
        // Загружаем сообщения из первого чата
        if (chats[0].messages && chats[0].messages.length > 0) {
          setIsHistoryLoaded(true); // Помечаем, что загружаем из истории
          setMessages(chats[0].messages);
        } else {
          setIsHistoryLoaded(true);
          setMessages([]);
        }
      } else {
        // Create new chat
        const newChat = await chatApi.createChat();
        setCurrentChat(newChat);
        loadedChatIdRef.current = newChat.id;
        setMessages([]);
      }
    } catch (error) {
      console.error('Error loading chats:', error);
    } finally {
      isLoadingRef.current = false;
      console.log('Loading chats finished');
    }
  }, [setCurrentChat, setMessages]);

  const loadChatById = useCallback(async (id: string) => {
    if (isLoadingRef.current) {
      console.log('[loadChatById] ⚠️ Already loading, skipping:', id);
      return;
    }
    try {
      console.log('[loadChatById] ✅✅✅ STARTING TO LOAD CHAT:', id);
      isLoadingRef.current = true;
      setLoading(true);
      const chat = await chatApi.getChat(id);
      console.log('[loadChatById] ✅ Chat loaded successfully:', chat.id, 'Messages:', chat.messages?.length || 0);
      setCurrentChat(chat);
      loadedChatIdRef.current = id;
      // Загружаем сообщения из чата
      if (chat.messages && chat.messages.length > 0) {
        console.log('[loadChatById] ✅ Setting messages:', chat.messages.length);
        setIsHistoryLoaded(true); // Помечаем, что загружаем из истории
        setMessages(chat.messages);
      } else {
        console.log('[loadChatById] No messages, setting empty array');
        setIsHistoryLoaded(true);
        setMessages([]);
      }
      console.log('[loadChatById] ✅✅✅ CHAT LOADING COMPLETED:', id);
    } catch (error) {
      console.error('[loadChatById] ❌ Error loading chat:', error);
      // Если чат не найден, создаем новый
      setMessages([]);
      setCurrentChat(null);
      loadedChatIdRef.current = null;
      isLoadingRef.current = false;
      if (!isLoadingRef.current) {
        console.log('[loadChatById] Chat not found, loading chats list');
        loadChats();
      }
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
      console.log('[loadChatById] ✅ Loading finished, isLoadingRef reset');
    }
  }, [setCurrentChat, setMessages, setLoading, loadChats]);

  // Сохраняем функцию в ref и делаем доступной глобально
  useEffect(() => {
    loadChatByIdRef.current = loadChatById;
    if (typeof window !== 'undefined') {
      (window as any).loadChatById = loadChatById;
      console.log('[Dashboard] ✅ Made loadChatById available globally and in ref');
    }
    return () => {
      if (typeof window !== 'undefined') {
        delete (window as any).loadChatById;
      }
      loadChatByIdRef.current = null;
    };
  }, [loadChatById]);
  
  // Логируем chatId при каждом рендере для отладки
  useEffect(() => {
    const urlChatId = getChatIdFromUrl();
    console.log('[Render] Current chatId state:', chatId, 'URL chatId:', urlChatId, 'Full URL:', typeof window !== 'undefined' ? window.location.href : 'N/A');
  });
  
  // Принудительная проверка при монтировании - ПРИОРИТЕТНАЯ
  useEffect(() => {
    console.log('[Mount Effect] 🔄 Dashboard mounted, user:', !!user);
    if (!user) {
      console.log('[Mount Effect] No user, skipping');
      return;
    }
    
    const checkAndLoad = () => {
      const urlChatId = getChatIdFromUrl();
      const searchParamsChatId = searchParams?.get('chatId');
      const currentChatId = urlChatId || searchParamsChatId;
      
      console.log('[Mount Check] 🔍 Checking - URL chatId:', urlChatId, 'SearchParams:', searchParamsChatId, 'Final:', currentChatId);
      console.log('[Mount Check] Loaded ref:', loadedChatIdRef.current, 'Is loading:', isLoadingRef.current);
      
      if (currentChatId) {
        if (currentChatId !== loadedChatIdRef.current && !isLoadingRef.current && loadChatByIdRef.current) {
          console.log('[Mount Check] ✅✅✅ LOADING CHAT ON MOUNT:', currentChatId);
          loadedChatIdRef.current = null; // Сбрасываем
          loadChatByIdRef.current(currentChatId);
        } else {
          console.log('[Mount Check] ❌ Skipping - same chat or loading');
        }
      } else {
        console.log('[Mount Check] ⚠️ No chatId in URL');
      }
    };
    
    // Проверяем сразу, через 100мс, 300мс и 500мс для надежности
    checkAndLoad();
    const timeout1 = setTimeout(checkAndLoad, 100);
    const timeout2 = setTimeout(checkAndLoad, 300);
    const timeout3 = setTimeout(checkAndLoad, 500);
    
    return () => {
      clearTimeout(timeout1);
      clearTimeout(timeout2);
      clearTimeout(timeout3);
    };
  }, [user, searchParams]);

  // Слушаем кастомное событие loadChat как резервный вариант
  useEffect(() => {
    const handleLoadChat = (e: Event) => {
      const customEvent = e as CustomEvent;
      const chatIdToLoad = customEvent.detail?.chatId;
      console.log('[Dashboard] ✅ Received loadChat event:', chatIdToLoad);
      if (chatIdToLoad && chatIdToLoad !== loadedChatIdRef.current && !isLoadingRef.current && loadChatByIdRef.current) {
        console.log('[Dashboard] ✅ Loading chat from event:', chatIdToLoad);
        loadChatByIdRef.current(chatIdToLoad);
      }
    };

    console.log('[Dashboard] ✅ Setting up loadChat listener');
    window.addEventListener('loadChat', handleLoadChat);
    
    return () => {
      window.removeEventListener('loadChat', handleLoadChat);
    };
  }, []); // Пустой массив зависимостей, так как используем ref

  // Слушаем изменения URL и принудительно обновляем
  useEffect(() => {
    const handleUrlChange = () => {
      console.log('[URL Change] Triggering force update');
      setForceUpdate(prev => prev + 1);
    };

    window.addEventListener('popstate', handleUrlChange);
    
    // Проверяем URL каждые 200мс для быстрой реакции
    const interval = setInterval(() => {
      const currentChatId = getChatIdFromUrl();
      const searchParamsChatId = searchParams?.get('chatId');
      const actualChatId = currentChatId || searchParamsChatId;
      
      if (actualChatId && actualChatId !== chatId) {
        console.log('[URL Check] ChatId changed in URL:', actualChatId, 'Current chatId state:', chatId);
        handleUrlChange();
      }
    }, 200);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('popstate', handleUrlChange);
    };
  }, [chatId, searchParams]);

  useEffect(() => {
    if (!user) {
      console.log('[useEffect] No user, skipping');
      return;
    }

    // Читаем chatId из URL напрямую - приоритет window.location
    const urlChatId = getChatIdFromUrl();
    const searchParamsChatId = searchParams?.get('chatId');
    const currentChatId = urlChatId || searchParamsChatId;
    
    console.log('[useEffect] 🔍 Checking - URL chatId:', urlChatId, 'SearchParams chatId:', searchParamsChatId, 'Final:', currentChatId);
    console.log('[useEffect] Loaded ref:', loadedChatIdRef.current, 'Current chat:', currentChat?.id, 'Is loading:', isLoadingRef.current, 'Force update:', forceUpdate);

    // Если есть chatId в URL - загружаем этот чат
    if (currentChatId) {
      // Всегда загружаем, если chatId отличается от загруженного ИЛИ от текущего чата
      const needsLoad = loadedChatIdRef.current !== currentChatId || (currentChat && currentChat.id !== currentChatId);
      console.log('[useEffect] Needs load?', needsLoad, 'Loaded ref:', loadedChatIdRef.current, 'Current chat id:', currentChat?.id, 'Target:', currentChatId);
      
      if (needsLoad && !isLoadingRef.current && loadChatByIdRef.current) {
        console.log('[useEffect] ✅✅✅ LOADING CHAT BY ID:', currentChatId);
        loadedChatIdRef.current = null; // Сбрасываем, чтобы загрузить заново
        loadChatByIdRef.current(currentChatId);
      } else {
        console.log('[useEffect] ❌ Skipping load - needsLoad:', needsLoad, 'isLoading:', isLoadingRef.current);
      }
    } else if (!currentChat && !isLoadingRef.current) {
      // Если нет chatId и нет текущего чата - создаем новый
      console.log('[useEffect] No chatId, loading chats list');
      loadedChatIdRef.current = null;
      loadChats();
    }
  }, [user, chatId, forceUpdate, currentChat, loadChats, searchParams]);

  // Генерируем ссылку для шаринга
  const handleShare = () => {
    const chatId = getChatIdFromUrl();
    if (chatId) {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      const link = `${baseUrl}/dashboard?chatId=${chatId}`;
      setShareLink(link);
      setShowShareModal(true);
    } else {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      setShareLink(`${baseUrl}/`);
      setShowShareModal(true);
    }
  };

  // Копирование ссылки
  const handleCopyLink = async () => {
    if (shareLink) {
      try {
        await navigator.clipboard.writeText(shareLink);
        setIsCopied(true);
        setTimeout(() => {
          setIsCopied(false);
        }, 2000);
      } catch (error) {
        console.error('Failed to copy link:', error);
      }
    }
  };

  // Редактировать - создаем новый чат
  const handleEdit = async () => {
    if (!user) return;
    
    try {
      // Очищаем текущие сообщения
      setMessages([]);
      setCurrentChat(null);
      loadedChatIdRef.current = null;
      setIsHistoryLoaded(false);
      // Перенаправляем на dashboard без chatId в URL (создаст новый чат)
      router.push('/dashboard');
      // Обновляем список чатов, чтобы новый чат появился в сайдбаре
      window.dispatchEvent(new CustomEvent('chatUpdated'));
    } catch (error) {
      console.error('Error creating new chat:', error);
      // В случае ошибки просто перенаправляем на dashboard
      router.push('/dashboard');
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!user) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      role: 'user',
      timestamp: new Date().toISOString(),
      userId: user.id,
    };

    setIsHistoryLoaded(false); // Новое сообщение - не из истории
    addMessage(userMessage);
    setLoading(true);
    
    // Запоминаем время начала запроса
    const startTime = Date.now();
    setRequestStartTime(startTime);

    try {
      const response = await chatApi.sendMessage(content, currentChat?.id);
      // Вычисляем время ответа
      const responseTime = (Date.now() - startTime) / 1000;
      const responseWithTime = { ...response, responseTime };
      addMessage(responseWithTime);
      setRequestStartTime(undefined); // Сбрасываем после получения ответа
      // Обновляем список чатов в Sidebar сразу
      window.dispatchEvent(new CustomEvent('chatUpdated'));
      // Обновляем список чатов еще раз через 3 секунды, чтобы подхватить сгенерированное название
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('chatUpdated'));
      }, 3000);
    } catch (error: any) {
      console.error('Error sending message:', error);
      const errorDetail = error?.message || 'Неизвестная ошибка';
      console.error('Error details:', errorDetail);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: `Произошла ошибка: ${errorDetail}. Проверьте консоль браузера и логи бэкенда.`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
      };
      addMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-white relative">
        {/* Sidebar - скрыт на мобильных, показывается через drawer */}
        <div className="hidden md:block">
          <Sidebar />
        </div>
        
        {/* Mobile Sidebar Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-50">
            <Sidebar 
              isMobileOpen={isMobileMenuOpen} 
              onMobileClose={() => setIsMobileMenuOpen(false)} 
            />
          </div>
        )}

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Mobile Header */}
          <div className="md:hidden flex items-center justify-between px-4 py-3 bg-white">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 transition-colors shadow-sm"
            >
              <div className="flex flex-col gap-1.5">
                <div className="w-4 h-[1.5px] bg-gray-900 rounded"></div>
                <div className="w-4 h-[1.5px] bg-gray-900 rounded"></div>
              </div>
            </button>
            
            {/* Кнопки More, Поделиться и Редактировать - только если есть сообщения */}
            {messages.length > 0 && (
              <div className="flex items-center gap-2">
                <button className="w-9 h-9 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors">
                  <MoreVertical size={18} className="text-gray-900" />
                </button>
                <button 
                  onClick={handleShare}
                  className="w-9 h-9 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors"
                >
                  <img src="/send.svg" alt="Поделиться" className="w-4 h-4" />
                </button>
                <button 
                  onClick={handleEdit}
                  className="w-9 h-9 rounded-full bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors"
                >
                  <img src="/edit.svg" alt="Редактировать" className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-hidden">
            <ChatWindow
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              isHistoryLoaded={isHistoryLoaded}
              requestStartTime={requestStartTime}
            />
          </div>
        </div>
      </div>

      {/* Модальное окно "Поделиться" для мобильной версии */}
      {showShareModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm animate-fadeIn"
          onClick={() => setShowShareModal(false)}
        >
          <div 
            className="bg-white rounded-3xl p-6 sm:p-8 max-w-md mx-4 shadow-2xl animate-slideUp"
            onClick={(e) => e.stopPropagation()}
            style={{ borderRadius: '24px' }}
          >
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 font-manrope text-center">
              Поделиться чатом
            </h3>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2 font-manrope">
                Ссылка на чат
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={shareLink}
                  readOnly
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-2xl text-sm text-gray-900 bg-gray-50 focus:outline-none focus:ring-1 focus:ring-gray-400 font-manrope"
                />
                <button
                  onClick={handleCopyLink}
                  className="px-4 py-2.5 bg-gray-900 text-white rounded-2xl hover:bg-gray-800 transition-colors font-medium text-sm font-manrope flex items-center gap-2"
                >
                  {isCopied ? (
                    <>
                      <span>✓</span>
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <span>📋</span>
                      <span>Копировать</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <button
              onClick={() => setShowShareModal(false)}
              className="w-full px-4 py-2.5 bg-gray-100 text-gray-900 rounded-2xl hover:bg-gray-200 transition-colors font-medium text-sm font-manrope"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}

