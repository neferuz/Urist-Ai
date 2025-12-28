import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import { ConditionalHeader } from '@/components/layout/ConditionalHeader';

const inter = Inter({ subsets: ['latin', 'cyrillic'] });
const manrope = Manrope({ 
  subsets: ['latin', 'cyrillic'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Urist - Умный помощник',
  description: 'Умный помощник для решения ваших задач',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <head>
        <script src="https://accounts.google.com/gsi/client" async defer></script>
      </head>
      <body className={`${inter.className} ${manrope.variable}`}>
        <div className="flex flex-col min-h-screen bg-white">
          <ConditionalHeader />
          <main className="flex-1 pt-0">{children}</main>
        </div>
      </body>
    </html>
  );
}

