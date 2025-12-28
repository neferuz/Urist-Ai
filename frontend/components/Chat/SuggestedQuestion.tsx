import React, { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';

interface SuggestedQuestionProps {
  question: string;
  onClick: () => void;
  delay?: number;
}

export const SuggestedQuestion: React.FC<SuggestedQuestionProps> = ({ question, onClick, delay = 200 }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Показываем с задержкой после завершения печати
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, delay);

    return () => clearTimeout(timer);
  }, [delay]);

  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-all duration-500 text-sm mt-4 ${
        isVisible 
          ? 'opacity-100 translate-y-0' 
          : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
    >
      <ArrowRight size={16} className="text-gray-400" />
      <span>{question}</span>
    </button>
  );
};

