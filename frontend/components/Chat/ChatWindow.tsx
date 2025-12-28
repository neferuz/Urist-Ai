'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Message } from '@/types';
import { MessageBubble } from './MessageBubble';
import { MessageInput } from './MessageInput';
import { TypingIndicator } from './TypingIndicator';
import { SuggestedQuestion } from './SuggestedQuestion';
import { MoreVertical, Copy, Check } from 'lucide-react';
import { chatApi } from '@/lib/api';
import { useChatStore } from '@/store/useChatStore';
import { useRouter } from 'next/navigation';

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
  showQuickButtons?: boolean;
  isHistoryLoaded?: boolean; // Флаг, указывающий, что сообщения загружены из истории
  requestStartTime?: number; // Время начала запроса
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  onSendMessage,
  isLoading = false,
  showQuickButtons = true,
  isHistoryLoaded = false,
  requestStartTime,
}) => {
  const { user } = useChatStore();
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastAIMessage = messages.filter(m => m.role === 'assistant').pop();
  const lastUserMessage = messages.filter(m => m.role === 'user').pop();
  const [isTypingFinished, setIsTypingFinished] = useState(false);
  const [suggestedQuestion, setSuggestedQuestion] = useState<string | null>(null);
  const [isLoadingQuestion, setIsLoadingQuestion] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  
  // Получаем chatId из URL
  const getChatIdFromUrl = () => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('chatId');
    }
    return null;
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Сбрасываем состояние завершения печати при новом сообщении или загрузке
  useEffect(() => {
    if (isLoading) {
      setIsTypingFinished(false);
      setSuggestedQuestion(null);
    }
  }, [isLoading, messages.length]);

  // Генерируем предложенный вопрос через AI после завершения печати
  useEffect(() => {
    if (isTypingFinished && lastUserMessage && lastAIMessage && !isLoadingQuestion && !suggestedQuestion) {
      setIsLoadingQuestion(true);
      chatApi.suggestQuestion(lastUserMessage.content, lastAIMessage.content)
        .then((response) => {
          setSuggestedQuestion(response.question);
        })
        .catch((error) => {
          console.error('Error generating suggested question:', error);
          setSuggestedQuestion('Расскажи подробнее об этом вопросе');
        })
        .finally(() => {
          setIsLoadingQuestion(false);
        });
    }
  }, [isTypingFinished, lastUserMessage, lastAIMessage, isLoadingQuestion, suggestedQuestion, isLoading]);

  // Генерируем ссылку для шаринга
  const handleShare = () => {
    const chatId = getChatIdFromUrl();
    if (chatId) {
      // В продакшене здесь будет реальный домен
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      const link = `${baseUrl}/dashboard?chatId=${chatId}`;
      setShareLink(link);
      setShowShareModal(true);
    } else {
      // Если нет chatId, создаем ссылку на главную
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
  const handleEdit = () => {
    router.push('/dashboard');
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      <div className="flex-1 overflow-y-auto min-h-0 relative">
        {/* Header with action buttons - показывается когда есть сообщения и пользователь авторизован - только на десктопе */}
        {messages.length > 0 && user && (
          <div className="hidden md:block sticky top-0 z-20 flex-shrink-0 backdrop-blur-2xl px-4 md:px-32 py-2">
            {/* Градиентный фон для плавного перехода - увеличенная высота */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-white/20 via-white/12 via-white/6 via-white/3 to-transparent pointer-events-none" style={{ height: '120px' }}></div>
            <div className="relative flex items-center justify-end gap-2">
              <button className="p-2.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100/80 rounded-lg transition-colors backdrop-blur-sm">
                <MoreVertical size={18} />
              </button>
              <button 
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-full hover:bg-gray-900 transition-colors text-sm font-medium"
              >
                <img src="/send.svg" alt="Отправить" className="w-4 h-4 brightness-0 invert" />
                <span>Поделиться</span>
              </button>
              <button 
                onClick={handleEdit}
                className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm border border-gray-300 flex items-center justify-center hover:bg-gray-50 transition-colors"
              >
                <img src="/edit.svg" alt="Редактировать" className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        
        <div className="py-6 px-4 md:px-32">
        {messages.map((message, index) => {
          // Определяем, является ли это новым AI сообщением (последнее сообщение от assistant)
          // Анимация печати только для последнего AI сообщения, когда загрузка завершена
          // И НЕ для сообщений, загруженных из истории
          const isNewAIMessage = message.role === 'assistant' && 
                                 index === messages.length - 1 && 
                                 !isLoading &&
                                 !isHistoryLoaded && // Не показываем анимацию для истории
                                 messages.length > 0;
          
          return (
            <div key={message.id}>
              <MessageBubble 
                message={message} 
                isStreaming={isNewAIMessage}
                onFinish={isNewAIMessage ? () => setIsTypingFinished(true) : undefined}
                requestStartTime={requestStartTime}
              />
              {/* Suggested question after last AI message */}
              {message.id === lastAIMessage?.id && !isLoading && isTypingFinished && suggestedQuestion && (
                <SuggestedQuestion
                  question={suggestedQuestion}
                  onClick={() => onSendMessage(suggestedQuestion)}
                  delay={200}
                />
              )}
            </div>
          );
        })}
        
        {isLoading && <TypingIndicator />}
        
        <div ref={messagesEndRef} />
        </div>
      </div>
      
      <div className="flex-shrink-0">
        <MessageInput onSend={onSendMessage} disabled={isLoading} />
      </div>

      {/* Модальное окно "Поделиться" */}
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
    </div>
  );
};

