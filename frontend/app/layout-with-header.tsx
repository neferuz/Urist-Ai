'use client';

import { Header } from '@/components/layout/Header';
import { usePathname } from 'next/navigation';

export default function LayoutWithHeader({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAuthPage = pathname?.startsWith('/login') || pathname?.startsWith('/register') || pathname?.startsWith('/forgot-password');

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />
      {children}
    </>
  );
}

