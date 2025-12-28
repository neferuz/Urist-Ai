'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Users, LogOut } from 'lucide-react';
import { useChatStore } from '@/store/useChatStore';
import { Manrope } from 'next/font/google';

const manrope = Manrope({
  subsets: ['latin', 'cyrillic'],
  weight: ['700'],
  variable: '--font-manrope',
});

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, setUser } = useChatStore();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const menuItems = [
    {
      icon: LayoutDashboard,
      label: 'Дашборд',
      href: '/admin',
      active: pathname === '/admin',
    },
    {
      icon: Users,
      label: 'Пользователи',
      href: '/admin/users',
      active: pathname === '/admin/users',
    },
  ];

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    router.push('/');
  };

  if (isCollapsed) {
    return (
      <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 transition-all duration-300 ease-in-out">
        <button
          onClick={() => setIsCollapsed(false)}
          className="p-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <img
            src="/swipe.svg"
            alt="Expand"
            className="w-5 h-5 rotate-180"
          />
        </button>
        <div className="flex-1 flex flex-col items-center gap-4">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`p-2 rounded-lg transition-colors ${
                  item.active
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={20} />
              </Link>
            );
          })}
        </div>
        <button
          onClick={handleLogout}
          className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          title="Выйти"
        >
          <LogOut size={20} />
        </button>
      </div>
    );
  }

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen transition-all duration-300 ease-in-out overflow-hidden">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <Link href="/admin" className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.svg"
              alt="Urist"
              className="w-6 h-6"
            />
            <h1 className={`text-xl font-bold text-gray-900 ${manrope.className}`}>
              Urist Admin
            </h1>
          </div>
          <button 
            onClick={() => setIsCollapsed(true)}
            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all duration-300 flex items-center justify-center"
          >
            <img
              src="/swipe.svg"
              alt="Swipe"
              className="w-5 h-5 transition-transform duration-300"
            />
          </button>
        </Link>
      </div>

      {/* Navigation Menu */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  item.active
                    ? 'bg-gray-100 text-gray-900 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={20} className={item.active ? 'text-gray-900' : 'text-gray-500'} />
                <span className="text-sm font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* User Profile */}
      <div className="px-4 py-3 border-t border-gray-100 bg-white">
        {user && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white border border-gray-300 flex items-center justify-center flex-shrink-0">
                <img
                  src="/user-profile-03.svg"
                  alt="Profile"
                  className="w-5 h-5"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">Администратор</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              title="Выйти"
            >
              <LogOut size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

