'use client';

import React from 'react';
import { Button } from '@/components/ui/Button';

interface QuickButtonsProps {
  onSelect: (message: string) => void;
  suggestions?: string[];
}

const defaultSuggestions = [
  'Привет! Как дела?',
  'Расскажи о себе',
  'Помоги с вопросом',
  'Что ты умеешь?',
];

export const QuickButtons: React.FC<QuickButtonsProps> = ({
  onSelect,
  suggestions = defaultSuggestions,
}) => {
  return (
    <div className="flex flex-wrap gap-2 p-4 border-b border-gray-200 dark:border-gray-700">
      {suggestions.map((suggestion, index) => (
        <Button
          key={index}
          variant="outline"
          size="sm"
          onClick={() => onSelect(suggestion)}
          className="text-sm"
        >
          {suggestion}
        </Button>
      ))}
    </div>
  );
};

