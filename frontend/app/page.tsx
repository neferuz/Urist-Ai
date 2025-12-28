'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useChatStore } from '@/store/useChatStore';
import { MainChatInput } from '@/components/Chat/MainChatInput';
import { ChatWindow } from '@/components/Chat/ChatWindow';
import { Sidebar } from '@/components/layout/Sidebar';
import { Message } from '@/types';
import { chatApi } from '@/lib/api';
import Link from 'next/link';
import { FileText, Mic, Menu, X, Newspaper, MoreVertical, Copy, Check } from 'lucide-react';
import Avatar from 'boring-avatars';

// Цветовая палитра для аватаров
const AVATAR_COLORS = ["#0a0310", "#49007e", "#ff005b", "#ff7d10", "#ffb238"];

export default function HomePage() {
  const router = useRouter();
  const { user, messages, addMessage, setLoading, isLoading, setMessages, setCurrentChat } = useChatStore();
  const [hasStartedChat, setHasStartedChat] = useState(false);
  const [hasInputText, setHasInputText] = useState(false);
  const [requestStartTime, setRequestStartTime] = useState<number | undefined>(undefined);
  const [showInDevelopmentModal, setShowInDevelopmentModal] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const handleSendMessage = async (content: string) => {
    setHasStartedChat(true);
    
    if (!user) {
      // Для неавторизованных пользователей можно показать сообщение или перенаправить на регистрацию
      // Пока просто добавим сообщение локально
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      role: 'user',
      timestamp: new Date().toISOString(),
      userId: user?.id,
    };

    addMessage(userMessage);
    setLoading(true);
    
    // Запоминаем время начала запроса
    const startTime = Date.now();
    setRequestStartTime(startTime);

    try {
      // TODO: Replace with actual API call
      if (user) {
        const response = await chatApi.sendMessage(content);
        // Вычисляем время ответа
        const responseTime = (Date.now() - startTime) / 1000;
        const responseWithTime = { ...response, responseTime };
        addMessage(responseWithTime);
        setRequestStartTime(undefined); // Сбрасываем после получения ответа
        // Обновляем список чатов в Sidebar
        window.dispatchEvent(new CustomEvent('chatUpdated'));
        // Не делаем редирект - пользователь уже видит чат с сайдбаром
      } else {
        // Mock response for non-authenticated users
        setTimeout(() => {
          const mockResponse: Message = {
            id: (Date.now() + 1).toString(),
            content: 'Привет! Я Urist, ваш умный помощник. Чтобы продолжить общение, пожалуйста, зарегистрируйтесь или войдите в систему.',
            role: 'assistant',
            timestamp: new Date().toISOString(),
          };
          addMessage(mockResponse);
          setLoading(false);
        }, 1000);
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      const errorDetail = error?.message || 'Неизвестная ошибка';
      console.error('Error details:', errorDetail);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: `Произошла ошибка: ${errorDetail}. Проверьте консоль для деталей.`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
      };
      addMessage(errorMessage);
      setLoading(false);
    } finally {
      if (user) {
        setLoading(false);
      }
    }
  };

  // Автоматически скрываем модальное окно через 2 секунды
  useEffect(() => {
    if (showInDevelopmentModal) {
      const timer = setTimeout(() => {
        setShowInDevelopmentModal(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [showInDevelopmentModal]);

  // Получаем chatId из URL
  const getChatIdFromUrl = () => {
    if (typeof window === 'undefined') return null;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('chatId');
    } catch (e) {
      return null;
    }
  };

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
      setHasStartedChat(false);
      // Перенаправляем на главную страницу
      router.push('/');
      // Обновляем список чатов
      window.dispatchEvent(new CustomEvent('chatUpdated'));
    } catch (error) {
      console.error('Error creating new chat:', error);
      router.push('/');
    }
  };

  // Если пользователь авторизован, показываем сайдбар
  if (user) {
    // Если начат чат, показываем окно чата с сайдбаром
    if (hasStartedChat && messages.length > 0) {
      return (
        <>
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
                  showQuickButtons={false}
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
                          <Check size={16} />
                          <span>Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy size={16} />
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
        </>
      );
    }

    // Главная страница с сайдбаром для авторизованных пользователей
    return (
      <>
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
          {/* Мобильная версия */}
          <div className="flex-1 flex flex-col md:hidden bg-white">
            {/* Mobile Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-white">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-100 transition-colors shadow-sm"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="w-4 h-[1.5px] bg-gray-900 rounded"></div>
                  <div className="w-4 h-[1.5px] bg-gray-900 rounded"></div>
                </div>
              </button>
              
              {/* Логотип по центру */}
              <div className="flex items-center gap-2">
                <img
                  src="/logo.svg"
                  alt="Urist"
                  className="w-8 h-8"
                />
                <h1 className="text-xl font-bold text-gray-900 tracking-tight font-manrope">
                  Urist
                </h1>
              </div>

              {/* Иконка профиля справа */}
              <button className="p-2 text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
                <div className="w-10 h-10 rounded-full overflow-hidden border-[3px] border-white flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Avatar
                    name={user?.name || user?.email || 'User'}
                    variant="marble"
                    size={40}
                    colors={AVATAR_COLORS}
                  />
                </div>
              </button>
            </div>

            {/* Логотип по центру (большой) */}
            <div className="flex-1 flex items-center justify-center pt-4 pb-4">
              <div className="text-center">
                <div className="inline-flex items-center justify-center gap-2 mb-2">
                  <img
                    src="/logo.svg"
                    alt="Urist"
                    className="w-12 h-12"
                  />
                  <h1 className="text-4xl font-bold text-gray-900 tracking-tight font-manrope">
                    Urist
                  </h1>
                </div>
              </div>
            </div>

            {/* Кнопки действий в 2 ряда (2x2) */}
            <div className="px-4 pb-6">
              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => setShowInDevelopmentModal(true)}
                  className="flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  <FileText size={20} className="text-gray-700" />
                  <span className="text-sm font-medium">Законы Узбекистана</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInDevelopmentModal(true)}
                  className="flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  <Mic size={20} className="text-gray-700" />
                  <span className="text-sm font-medium">Голосовой режим</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInDevelopmentModal(true)}
                  className="flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  <FileText size={20} className="text-gray-700" />
                  <span className="text-sm font-medium">Документ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowInDevelopmentModal(true)}
                  className="flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  <Newspaper size={20} className="text-gray-700" />
                  <span className="text-sm font-medium">Свежие новости</span>
                </button>
              </div>
            </div>

            {/* Инпут внизу */}
            <div className="px-4 pb-4">
              <MainChatInput onSend={handleSendMessage} disabled={isLoading} onInputChange={setHasInputText} />
            </div>
          </div>

          {/* Десктопная версия */}
          <div className="hidden md:flex flex-1 flex-col items-center justify-center px-4">
            <div className="w-full max-w-3xl mx-auto text-center">
              {/* Large Logo */}
              <div className="mb-12">
                <div className="inline-flex items-center justify-center gap-3 mb-4">
                  <img
                    src="/logo.svg"
                    alt="Urist"
                    className="w-12 h-12"
                  />
                  <h1 className="text-5xl font-bold text-gray-900 tracking-tight font-manrope">
                    Urist
                  </h1>
                </div>
              </div>

              {/* Chat Input */}
              <MainChatInput onSend={handleSendMessage} disabled={isLoading} onInputChange={setHasInputText} />

              {/* Кнопки действий в ряд - после инпута */}
              <div className="mt-4">
                <div className="flex items-center justify-center gap-2 flex-wrap max-w-2xl mx-auto">
                  <button
                    type="button"
                    onClick={() => setShowInDevelopmentModal(true)}
                    className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium"
                  >
                    <FileText size={18} className="text-gray-700" />
                    <span>Законы Узбекистана</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowInDevelopmentModal(true)}
                    className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium"
                  >
                    <Mic size={18} className="text-gray-700" />
                    <span>Голосовой режим</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowInDevelopmentModal(true)}
                    className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium"
                  >
                    <FileText size={18} className="text-gray-700" />
                    <span>Документ</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Модальное окно "В разработке" */}
      {showInDevelopmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="relative bg-white rounded-2xl shadow-2xl px-6 py-3 animate-slideUp z-10" style={{ borderRadius: '32px' }}>
            <p className="text-sm font-semibold text-gray-900 font-manrope">В разработке</p>
          </div>
        </div>
      )}
      </>
    );
  }

  // Если начат чат, показываем окно чата (для неавторизованных)
  if (hasStartedChat && messages.length > 0) {
    return (
      <div className="flex flex-col h-[calc(100vh-80px)] container mx-auto px-4">
        <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col">
          <ChatWindow
            messages={messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            showQuickButtons={false}
          />
        </div>
      </div>
    );
  }

  // Главная страница с большим логотипом и полем ввода (для неавторизованных)
  return (
    <div className="flex flex-col min-h-[calc(100vh-80px)] bg-white">
      {/* Мобильная версия */}
      <div className="flex-1 flex flex-col md:hidden">
        {/* Логотип вверху */}
        <div className="flex-1 flex items-center justify-center pt-8 pb-4">
          <div className="text-center">
            <div className="inline-flex items-center justify-center gap-2 mb-2">
              <img
                src="/logo.svg"
                alt="Urist"
                className="w-10 h-10"
              />
              <h1 className="text-4xl font-bold text-gray-900 tracking-tight font-manrope">
                Urist
              </h1>
            </div>
          </div>
        </div>

        {/* Кнопки действий в ряд */}
        <div className="px-4 pb-6">
          <div className="flex items-center justify-center gap-2 flex-wrap max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setShowInDevelopmentModal(true)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium"
            >
              <FileText size={16} className="text-gray-700" />
              <span>Законы Узбекистана</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInDevelopmentModal(true)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium"
            >
              <Mic size={16} className="text-gray-700" />
              <span>Голосовой режим</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInDevelopmentModal(true)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium"
            >
              <FileText size={16} className="text-gray-700" />
              <span>Документ</span>
            </button>
          </div>
        </div>

        {/* Инпут внизу */}
        <div className="px-4 pb-4">
          <MainChatInput onSend={handleSendMessage} disabled={isLoading} />
        </div>

        {/* Footer Disclaimer - только для неавторизованных */}
        {!user && (
          <p className="px-4 pb-4 text-xs text-gray-500 text-center">
            Отправляя сообщения Urist, ты соглашаешься с нашими{' '}
            <Link href="/privacy" className="font-medium hover:text-gray-700">
              Условиями
            </Link>
            {' '}и{' '}
            <Link href="/privacy" className="font-medium hover:text-gray-700">
              Политикой конфиденциальности
            </Link>
            .
          </p>
        )}
      </div>

      {/* Десктопная версия */}
      <div className="hidden md:flex flex-col min-h-[calc(100vh-80px)] px-4 relative">
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-3xl mx-auto text-center">
          {/* Large Logo */}
          <div className="mb-12">
            <div className="inline-flex items-center justify-center gap-3 mb-4">
              <img
                src="/logo.svg"
                alt="Urist"
                className="w-12 h-12"
              />
              <h1 className="text-5xl font-bold text-gray-900 tracking-tight font-manrope">
                Urist
              </h1>
            </div>
          </div>

          {/* Chat Input */}
          <MainChatInput onSend={handleSendMessage} disabled={isLoading} />

          {/* Кнопки действий в ряд - после инпута */}
          <div className="mt-4">
            <div className="flex items-center justify-center gap-2 flex-wrap max-w-2xl mx-auto">
              <button
                type="button"
                onClick={() => setShowInDevelopmentModal(true)}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                <FileText size={18} className="text-gray-700" />
                <span>Законы Узбекистана</span>
              </button>

              <button
                type="button"
                onClick={() => setShowInDevelopmentModal(true)}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                <Mic size={18} className="text-gray-700" />
                <span>Голосовой режим</span>
              </button>

              <button
                type="button"
                onClick={() => setShowInDevelopmentModal(true)}
                className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                <FileText size={18} className="text-gray-700" />
                <span>Документ</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Disclaimer - только для неавторизованных, внизу экрана */}
        {!user && (
          <div className="absolute bottom-4 left-0 right-0 text-center">
            <p className="text-sm text-gray-500">
              Отправляя сообщения Urist, ты соглашаешься с нашими{' '}
              <Link href="/privacy" className="font-medium hover:text-gray-700">
                Условиями
              </Link>
              {' '}и{' '}
              <Link href="/privacy" className="font-medium hover:text-gray-700">
                Политикой конфиденциальности
              </Link>
              .
            </p>
          </div>
        )}
      </div>

      {/* Модальное окно "В разработке" */}
      {showInDevelopmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="relative bg-white rounded-2xl shadow-2xl px-6 py-3 animate-slideUp z-10" style={{ borderRadius: '32px' }}>
            <p className="text-sm font-semibold text-gray-900 font-manrope">В разработке</p>
          </div>
        </div>
      )}
    </div>
  );
}

