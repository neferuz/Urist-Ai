import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export const HeroSection: React.FC = () => {
  return (
    <section className="py-20 px-4">
      <div className="container mx-auto max-w-4xl text-center">
        <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">
          Добро пожаловать в Urist
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
          Умный помощник для решения ваших задач. Начните общение прямо сейчас.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/register">
            <Button size="lg">Начать бесплатно</Button>
          </Link>
          <Link href="/about">
            <Button variant="outline" size="lg">
              Узнать больше
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

