import React from 'react';
import { Card } from '@/components/ui/Card';

export default function AboutPage() {
  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-gray-900 dark:text-white">
          О проекте
        </h1>
        
        <Card className="mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
            Что такое Urist?
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            Urist — это умный помощник, созданный для решения ваших задач и ответов на вопросы.
            Наша цель — предоставить удобный и интуитивный интерфейс для общения с искусственным интеллектом.
          </p>
        </Card>

        <Card className="mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
            Возможности
          </h2>
          <ul className="list-disc list-inside space-y-2 text-gray-600 dark:text-gray-400">
            <li>Быстрые и точные ответы на ваши вопросы</li>
            <li>История всех ваших разговоров</li>
            <li>Удобный и современный интерфейс</li>
            <li>Поддержка темной темы</li>
            <li>Безопасное хранение данных</li>
          </ul>
        </Card>

        <Card>
          <h2 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">
            Технологии
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Проект построен на современном стеке технологий: Next.js, React, TypeScript, Tailwind CSS и Zustand.
          </p>
        </Card>
      </div>
    </div>
  );
}

