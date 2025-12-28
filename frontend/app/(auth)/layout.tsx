'use client';

import { usePathname } from 'next/navigation';
import { Header } from '@/components/layout/Header';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Не показываем Header на страницах авторизации
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <main className="flex-1">{children}</main>
    </div>
  );
}

