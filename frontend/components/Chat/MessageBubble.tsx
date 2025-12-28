import React, { useState, useEffect, useRef } from 'react';
import { Message } from '@/types';
import { ThumbsUp, ThumbsDown, Copy, Check } from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  onFinish?: () => void;
  requestStartTime?: number; // Время начала запроса
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isStreaming = false, onFinish, requestStartTime }) => {
  const isUser = message.role === 'user';
  const [displayedText, setDisplayedText] = useState(isUser ? message.content : '');
  const [isTyping, setIsTyping] = useState(false);
  const [isFinished, setIsFinished] = useState(isUser); // Для пользовательских сообщений сразу finished
  const [isCopied, setIsCopied] = useState(false);
  const [showCopiedModal, setShowCopiedModal] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [responseTime, setResponseTime] = useState<number | undefined>(message.responseTime);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentIndexRef = useRef(0);
  const typingStartTimeRef = useRef<number | null>(null);

  useEffect(() => {
    if (isUser) {
      // Для пользовательских сообщений показываем сразу
      setDisplayedText(message.content);
      return;
    }

    // Очищаем предыдущий таймер при любом изменении
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }

    // Для AI сообщений - анимация печати
    if (isStreaming && message.content) {
      setIsTyping(true);
      setIsFinished(false); // Сбрасываем при начале новой печати
      setDisplayedText('');
      currentIndexRef.current = 0;
      // Запоминаем время начала печати
      if (!typingStartTimeRef.current) {
        typingStartTimeRef.current = requestStartTime || Date.now();
      }
      
      const fullText = message.content;
      
      // Функция для плавной печати с разной скоростью для разных символов
      const typeNextChar = () => {
        if (currentIndexRef.current < fullText.length) {
          const char = fullText[currentIndexRef.current];
          currentIndexRef.current++;
          setDisplayedText(fullText.substring(0, currentIndexRef.current));
          
          // Разная задержка для разных символов для более естественной печати (ускорено в 3 раза)
          let delay = 10; // базовая задержка (было 30)
          if (char === ' ' || char === '\n') {
            delay = 5; // пробелы и переносы строк быстрее (было 15)
          } else if (char === '.' || char === '!' || char === '?' || char === ',') {
            delay = 15; // знаки препинания медленнее для паузы (было 50)
          } else {
            delay = 8; // обычные символы (было 25)
          }
          
          if (currentIndexRef.current < fullText.length) {
            intervalRef.current = setTimeout(typeNextChar, delay);
          } else {
            setIsTyping(false);
            // Вычисляем время ответа
            if (typingStartTimeRef.current) {
              const time = (Date.now() - typingStartTimeRef.current) / 1000;
              setResponseTime(time);
              typingStartTimeRef.current = null;
            }
            // Задержка перед показом блоков для плавности
            setTimeout(() => {
              setIsFinished(true);
              if (onFinish) onFinish();
            }, 200);
          }
        } else {
          setIsTyping(false);
          // Вычисляем время ответа при завершении печати
          if (typingStartTimeRef.current) {
            const time = (Date.now() - typingStartTimeRef.current) / 1000;
            setResponseTime(time);
            typingStartTimeRef.current = null;
          }
          setTimeout(() => {
            setIsFinished(true);
            if (onFinish) onFinish();
          }, 200);
        }
      };
      
      // Начинаем печать (ускорено)
      intervalRef.current = setTimeout(typeNextChar, 10);
      
      return () => {
        if (intervalRef.current) {
          clearTimeout(intervalRef.current);
          intervalRef.current = null;
        }
      };
    } else if (message.content) {
      // Если не streaming, показываем сразу
      setDisplayedText(message.content);
      setIsTyping(false);
      setIsFinished(true);
      // Если есть сохраненное время ответа, используем его
      if (message.responseTime !== undefined) {
        setResponseTime(message.responseTime);
      }
    }
  }, [message.id, message.content, isUser, isStreaming, message.responseTime, requestStartTime]);
  
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
      <div className={`max-w-[80%] ${isUser ? 'flex flex-col items-end' : 'flex flex-col items-start'}`}>
        {/* Message Bubble */}
        <div
          className={`px-4 py-3 ${
            isUser
              ? 'bg-gray-100 text-gray-900 border border-gray-200 rounded-3xl rounded-br-md'
              : 'bg-transparent text-gray-900 rounded-3xl'
          }`}
        >
          <p className="text-base whitespace-pre-wrap break-words leading-relaxed">
            {displayedText}
          </p>
        </div>

        {/* Interaction Icons for AI messages */}
        {!isUser && (
          <>
            <div 
              className={`flex items-center gap-4 mt-2 text-gray-500 transition-all duration-500 ${
                isFinished 
                  ? 'opacity-100 translate-y-0' 
                  : 'opacity-0 translate-y-2 pointer-events-none'
              }`}
            >
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(message.content);
                  setIsCopied(true);
                  setShowCopiedModal(true);
                  setTimeout(() => {
                    setIsCopied(false);
                    setShowCopiedModal(false);
                  }, 2000);
                }}
                className="p-1 hover:text-gray-700 transition-colors" 
                aria-label="Копировать"
              >
                {isCopied ? (
                  <Check size={16} className="text-green-600" />
                ) : (
                  <Copy size={16} />
                )}
            </button>
              <button 
                onClick={() => {
                  setIsLiked(!isLiked);
                  if (isDisliked) setIsDisliked(false);
                }}
                className={`p-1 transition-colors ${
                  isLiked ? 'text-blue-600' : 'hover:text-gray-700 text-gray-500'
                }`}
                aria-label="Нравится"
              >
              <ThumbsUp size={16} />
            </button>
              <button 
                onClick={() => {
                  setIsDisliked(!isDisliked);
                  if (isLiked) setIsLiked(false);
                }}
                className={`p-1 transition-colors ${
                  isDisliked ? 'text-red-600' : 'hover:text-gray-700 text-gray-500'
                }`}
                aria-label="Не нравится"
              >
              <ThumbsDown size={16} />
            </button>
              {(() => {
                // Вычисляем реальное время ответа
                let responseTimeText = '';
                
                // Используем сохраненное время ответа из сообщения или вычисленное
                const timeToShow = responseTime !== undefined ? responseTime : message.responseTime;
                
                if (timeToShow !== undefined) {
                  const seconds = timeToShow;
                  responseTimeText = `${seconds.toFixed(1)}с ${seconds < 2 ? 'Быстро' : seconds < 5 ? 'Нормально' : 'Медленно'}`;
                } else if (requestStartTime && isFinished) {
                  // Вычисляем время ответа на основе времени начала запроса (для текущего сообщения)
                  const calculatedTime = (Date.now() - requestStartTime) / 1000;
                  responseTimeText = `${calculatedTime.toFixed(1)}с ${calculatedTime < 2 ? 'Быстро' : calculatedTime < 5 ? 'Нормально' : 'Медленно'}`;
                }
                
                // Если нет данных, показываем дефолтное значение только если это не история
                if (!responseTimeText && !message.responseTime && !requestStartTime) {
                  responseTimeText = '1,4с Быстро';
                }
                
                return responseTimeText ? (
                  <span className="text-xs text-gray-400 ml-2">{responseTimeText}</span>
                ) : null;
              })()}
            </div>

            {/* Модальное окно "Скопировано" */}
            {showCopiedModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
                <div className="relative bg-white rounded-2xl shadow-2xl px-6 py-3 animate-slideUp z-10" style={{ borderRadius: '32px' }}>
                  <p className="text-sm font-semibold text-gray-900 font-manrope">Скопировано</p>
                </div>
          </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
