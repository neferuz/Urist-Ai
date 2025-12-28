'use client';

import React, { useState, KeyboardEvent, useRef, useEffect } from 'react';
import { Paperclip, Rocket, ChevronDown, ArrowUp, Search, FileText, Mic, Waves } from 'lucide-react';

interface MainChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  onInputChange?: (hasText: boolean) => void;
}

export const MainChatInput: React.FC<MainChatInputProps> = ({
  onSend,
  disabled = false,
  onInputChange,
}) => {
  const [message, setMessage] = useState('');
  const [showAutoMenu, setShowAutoMenu] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
    if (onInputChange) {
      onInputChange(message.trim().length > 0);
    }
    // Отправляем событие для header только если window доступен
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('inputTextChange', { detail: { hasText: message.trim().length > 0 } });
      window.dispatchEvent(event);
    }
  }, [message, onInputChange]);

  const handleSend = () => {
    if (message.trim() && !disabled) {
      const messageToSend = message.trim();
      setMessage(''); // Очищаем инпут
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      // Обновляем состояние инпута
      if (onInputChange) {
        onInputChange(false);
      }
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('inputTextChange', { detail: { hasText: false } });
        window.dispatchEvent(event);
      }
      // Отправляем сообщение
      onSend(messageToSend);
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Main Input */}
      <div className="relative mb-5">
        <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-3xl px-3 sm:px-4 py-2.5 sm:py-3.5 hover:border-gray-400 transition-colors">
          {/* Attachment Icon */}
          <button
            type="button"
            className="p-1.5 sm:p-2 text-black hover:opacity-70 flex-shrink-0 flex items-center justify-center"
            aria-label="Прикрепить файл"
          >
            <Paperclip size={18} className="sm:w-5 sm:h-5" />
          </button>

          {/* Text Input */}
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isMobile ? "Спроси Urist" : "Что ты хочешь узнать?"}
            disabled={disabled}
            rows={1}
            className="flex-1 resize-none bg-transparent border-0 focus:outline-none text-gray-900 placeholder-gray-500 text-sm sm:text-base leading-5 sm:leading-6 min-h-[20px] sm:min-h-[24px] max-h-[200px] overflow-y-auto flex items-center"
            style={{ lineHeight: '1.5' }}
          />

          {/* Auto Button */}
          <div className="relative flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowAutoMenu(!showAutoMenu)}
              className="flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium text-black hover:bg-gray-100 transition-colors"
            >
              <Rocket size={14} className="sm:w-4 sm:h-4" />
              <span>Авто</span>
              <ChevronDown size={14} className="sm:w-4 sm:h-4" />
            </button>
          </div>

          {/* Send Button */}
          <button
            type="button"
            onClick={handleSend}
            disabled={disabled || !message.trim()}
            className="p-1.5 sm:p-2 rounded-full bg-gray-200 text-black hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0 flex items-center justify-center"
            aria-label="Отправить"
          >
            <ArrowUp size={18} className="sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

