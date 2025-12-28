import React from 'react';
import Link from 'next/link';

interface AuthHeaderProps {
  title: string;
  subtitle?: string;
}

export const AuthHeader: React.FC<AuthHeaderProps> = ({ title, subtitle }) => {
  return (
    <div className="text-center mb-8">
      <Link href="/" className="inline-block mb-4">
        <h1 className="text-3xl font-bold text-blue-600 dark:text-blue-400">
          Urist
        </h1>
      </Link>
      <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
        {title}
      </h2>
      {subtitle && (
        <p className="text-gray-600 dark:text-gray-400">{subtitle}</p>
      )}
    </div>
  );
};

