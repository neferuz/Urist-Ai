'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, MessageSquare, History, CircleUser, Menu, LogOut, RotateCcw, X } from 'lucide-react';
import { HiOutlineViewGrid } from 'react-icons/hi';
import Avatar from 'boring-avatars';
import { useChatStore } from '@/store/useChatStore';
import { chatApi } from '@/lib/api';
import { Chat } from '@/types';

// Цветовая палитра для аватаров
const AVATAR_COLORS = ["#0a0310", "#49007e", "#ff005b", "#ff7d10", "#ffb238"];

interface SidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen, onMobileClose }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, setUser } = useChatStore();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const isLoadingRef = useRef(false);
  const lastFetchTimeRef = useRef<number>(0);

  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('pendingChatId');
    setUser(null);
    router.push('/');
    setShowLogoutModal(false);
  };

  const handleLogoutClick = () => {
    setIsClosing(false);
    setShowLogoutModal(true);
  };

  const handleCloseModal = () => {
    setIsClosing(true);
    setTimeout(() => {
      setShowLogoutModal(false);
      setIsClosing(false);
    }, 300); // Время анимации закрытия
  };

  const fetchChats = useCallback(async () => {
    if (!user || isLoadingRef.current) return; // Предотвращаем параллельные запросы
    
    // Throttle: не чаще раза в 2 секунды
    const now = Date.now();
    if (now - lastFetchTimeRef.current < 2000) {
      return;
    }
    lastFetchTimeRef.current = now;
    
    try {
      isLoadingRef.current = true;
      setLoading(true);
      const userChats = await chatApi.getChats();
      setChats(userChats);
    } catch (error) {
      console.error('Error fetching chats:', error);
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchChats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Обновляем список чатов при изменении
  useEffect(() => {
    if (!user) return;
    
    const handleChatUpdate = () => {
      // Добавляем небольшую задержку, чтобы избежать множественных вызовов
      setTimeout(() => {
        fetchChats();
      }, 500);
    };

    window.addEventListener('chatUpdated', handleChatUpdate);
    return () => {
      window.removeEventListener('chatUpdated', handleChatUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);


  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    // Для старых чатов показываем только месяц
    if (diffDays >= 7) {
      const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 
                         'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
      return monthNames[date.getMonth()];
    }
    
    if (diffDays === 0) return 'Сегодня';
    if (diffDays === 1) return 'Вчера';
    return `${diffDays} дня назад`;
  };

  const groupChatsByDate = (chats: Chat[]) => {
    const groups: { [key: string]: Chat[] } = {};
    
    // Сначала сортируем чаты по дате обновления (новые сверху)
    const sortedChats = [...chats].sort((a, b) => {
      const dateA = new Date(a.updatedAt || a.createdAt).getTime();
      const dateB = new Date(b.updatedAt || b.createdAt).getTime();
      return dateB - dateA; // Новые сверху
    });
    
    sortedChats.forEach(chat => {
      const date = formatDate(chat.updatedAt || chat.createdAt);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(chat);
    });
    
    // Сортируем чаты внутри каждой группы (новые сверху)
    Object.keys(groups).forEach(date => {
      groups[date].sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.createdAt).getTime();
        const dateB = new Date(b.updatedAt || b.createdAt).getTime();
        return dateB - dateA; // Новые сверху
      });
    });
    
    return groups;
  };

  const menuItems = [
    {
      icon: MessageSquare,
      label: 'Новый Чат',
      href: '/',
      active: pathname === '/',
    },
    {
      icon: History,
      label: 'История',
      href: '/dashboard/history',
      active: pathname === '/dashboard/history',
    },
  ];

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
              <Link
            href="/"
                className={`p-2 rounded-lg transition-colors ${
              pathname === '/'
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
            <MessageSquare size={20} />
              </Link>
        </div>
            {user && (
              <div className="w-8 h-8 rounded-full overflow-hidden border-[3px] border-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Avatar
                  name={user.name || user.email || 'User'}
                  variant="marble"
                  size={32}
                  colors={AVATAR_COLORS}
                />
              </div>
            )}
      </div>
    );
  }

  // На мобильных показываем как drawer
  if (isMobileOpen !== undefined) {
    return (
      <>
        {/* Overlay с анимацией */}
        {isMobileOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden animate-fadeIn"
            onClick={onMobileClose}
          />
        )}
        {/* Sidebar Drawer с улучшенной анимацией */}
        <div className={`
          fixed top-0 left-0 h-full w-full md:w-64 bg-white border-r border-gray-200 flex flex-col z-50 transition-transform duration-300 ease-out overflow-hidden
          md:relative md:translate-x-0
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          {/* Close button для мобильных */}
          <div className={`md:hidden px-5 py-5 border-b border-gray-100 flex items-center justify-between ${isMobileOpen ? 'animate-fadeIn' : ''}`} style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.svg"
                alt="Urist"
                className="w-6 h-6"
              />
              <h1 className="text-xl font-bold text-gray-900 font-manrope">
                Urist
              </h1>
            </div>
            <button 
              onClick={onMobileClose}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all"
            >
              <X size={24} />
            </button>
          </div>
          
          {/* Desktop Logo */}
          <div className="hidden md:block px-5 py-5 border-b border-gray-100">
            <Link href="/" className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.svg"
                  alt="Urist"
                  className="w-6 h-6"
                />
                <h1 className="text-xl font-bold text-gray-900 font-manrope">
                  Urist
                </h1>
              </div>
              <button 
                onClick={() => setIsCollapsed(true)}
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all duration-300 flex items-center justify-center group"
              >
                <img
                  src="/swipe.svg"
                  alt="Swipe"
                  className="w-5 h-5 transition-transform duration-300 group-hover:scale-110"
                />
              </button>
            </Link>
          </div>

          {/* Search */}
          <div className={`px-4 py-4 border-b border-gray-100 ${isMobileOpen ? 'animate-fadeIn' : ''}`} style={{ animationDelay: '0.15s', opacity: isMobileOpen ? 1 : 0 }}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-black" size={18} />
              <input
                type="text"
                placeholder="Поиск"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-gray-100 rounded-full text-sm text-gray-900 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-gray-300 focus:bg-gray-50 transition-all border border-gray-200"
              />
              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-500 font-medium">
                ⌘K
              </span>
            </div>
          </div>

          {/* Navigation Menu - Фиксированный */}
          <div className={`px-3 py-3 border-b border-gray-100 ${isMobileOpen ? 'animate-fadeIn' : ''}`} style={{ animationDelay: '0.2s', opacity: isMobileOpen ? 1 : 0 }}>
            <div className="space-y-1">
              <Link
                href="/"
                onClick={onMobileClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                  pathname === '/'
                    ? 'bg-gray-100 text-gray-900 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <MessageSquare size={20} className={pathname === '/' ? 'text-gray-900' : 'text-gray-500'} />
                <span className="text-sm font-medium">Новый Чат</span>
              </Link>
            </div>
          </div>

          {/* Recent Chats - История всегда открыта, скроллируемая */}
          <div className="flex-1 flex flex-col overflow-hidden px-3">
            {/* Заголовок "История" - фиксированный */}
            <div className="flex items-center gap-2 py-4 flex-shrink-0">
              <RotateCcw className="w-4 h-4 text-gray-600 cursor-pointer hover:text-gray-900 transition-colors" onClick={fetchChats} />
              <h3 className="text-sm font-medium text-gray-900">История</h3>
            </div>

            {/* Список чатов - скроллируемый */}
            {chats.length > 0 && (
              <div className="flex-1 overflow-y-auto scrollbar-hide">
                <div className="space-y-0 border-l border-gray-200 pl-3">
                  {(() => {
                    // Фильтруем чаты по поисковому запросу
                    const filteredChats = searchQuery.trim()
                      ? chats.filter(chat => 
                          chat.title.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                      : chats;
                    
                    // Если нет результатов поиска, показываем сообщение
                    if (searchQuery.trim() && filteredChats.length === 0) {
                      return (
                        <div className="py-8 text-center animate-slideInFromTop">
                          <p className="text-sm text-gray-500">Ничего не найдено</p>
                        </div>
                      );
                    }
                    
                    const groupedChats = groupChatsByDate(filteredChats);
                    // Сортируем группы по дате: Сегодня -> Вчера -> X дня назад -> Месяцы
                    const dateKeys = Object.keys(groupedChats).sort((a, b) => {
                      // Приоритет: Сегодня -> Вчера -> X дня назад -> Месяцы
                      const priority: { [key: string]: number } = {
                        'Сегодня': 1,
                        'Вчера': 2,
                      };
                      
                      const priorityA = priority[a] || (a.includes('дня назад') ? 3 : 4);
                      const priorityB = priority[b] || (b.includes('дня назад') ? 3 : 4);
                      
                      if (priorityA !== priorityB) {
                        return priorityA - priorityB;
                      }
                      
                      // Если оба месяца, сортируем по дате (новые сверху)
                      if (priorityA === 4) {
                        // Находим самый новый чат в каждой группе
                        const newestA = Math.max(...groupedChats[a].map(chat => 
                          new Date(chat.updatedAt || chat.createdAt).getTime()
                        ));
                        const newestB = Math.max(...groupedChats[b].map(chat => 
                          new Date(chat.updatedAt || chat.createdAt).getTime()
                        ));
                        return newestB - newestA; // Новые сверху
                      }
                      
                      return 0;
                    });
                    
                    return dateKeys.map((date, dateIndex) => (
                      <div key={date} className="mb-4" style={{ 
                        animation: searchQuery.trim() ? `slideInFromTop 0.3s ease-out ${dateIndex * 0.05}s both` : 'none'
                      }}>
                        <h5 className="text-xs font-medium text-gray-500 mb-2">{date}</h5>
                        <div className="space-y-0">
                          {groupedChats[date].map((chat, chatIndex) => {
                            const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
                            const chatId = urlParams?.get('chatId');
                            const isActive = chatId === chat.id || (pathname === '/dashboard' && !chatId && chat.id === chats[0]?.id);
                            return (
                              <button
                                key={chat.id}
                                type="button"
                                style={{
                                  animation: searchQuery.trim() 
                                    ? `slideInFromTop 0.3s ease-out ${(dateIndex * 0.05) + (chatIndex * 0.03)}s both`
                                    : 'none',
                                  opacity: searchQuery.trim() ? 0 : 1
                                }}
                                onClick={(e) => {
                                  e.preventDefault();
                                  if (chatId === chat.id && pathname === '/dashboard') {
                                    console.log('[Sidebar] Already on this chat, skipping');
                                    return;
                                  }
                                  const targetUrl = `/dashboard?chatId=${chat.id}`;
                                  console.log('[Sidebar] ✅ Clicking chat:', chat.id, 'Navigating to:', targetUrl);
                                  
                                  // Используем window.location для полной перезагрузки - это гарантирует загрузку чата
                                  window.location.href = targetUrl;
                                  if (onMobileClose) onMobileClose();
                                }}
                                className={`w-full text-left px-3 py-2.5 text-sm rounded-lg transition-colors block ${
                                  isActive
                                    ? 'bg-gray-100 text-gray-900'
                                    : 'text-gray-700 hover:bg-gray-50'
                                }`}
                                title={chat.title}
                              >
                                {chat.title.length > 35 ? `${chat.title.substring(0, 35)}...` : chat.title}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="px-4 py-3 border-t border-gray-100 bg-white">
            {user && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-full overflow-hidden border-[3px] border-white flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Avatar
                      name={user.name || user.email || 'User'}
                      variant="marble"
                      size={40}
                      colors={AVATAR_COLORS}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                    <p className="text-xs text-gray-500 truncate">Профиль</p>
                  </div>
                </div>
                <button
                  onClick={handleLogoutClick}
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0 ml-2"
                  aria-label="Выйти"
                >
                  <LogOut size={18} />
                </button>
              </div>
            )}
          </div>

          {/* Модальное окно подтверждения выхода */}
          {showLogoutModal && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              {/* Blur фон с анимацией */}
              <div 
                className={`absolute inset-0 bg-black/40 backdrop-blur-md transition-opacity duration-300 ${
                  isClosing ? 'opacity-0' : 'opacity-100 animate-fadeIn'
                }`}
                onClick={handleCloseModal}
              />
              
              {/* Модальное окно с анимацией */}
              <div 
                className={`relative bg-white shadow-2xl max-w-md w-full mx-4 z-10 transition-all duration-300 ${
                  isClosing ? 'animate-slideDown opacity-0' : 'animate-slideUp opacity-100'
                }`}
                style={{ borderRadius: '32px' }}
              >
                <div className="p-8">
                  <div className="mb-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2 font-manrope">
                      Выход из аккаунта
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed font-manrope">
                      Вы уверены, что хотите выйти из аккаунта?
                    </p>
                  </div>
                  
                  <div className="flex gap-3 justify-end">
                    <button
                      onClick={handleCloseModal}
                      className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all duration-200 font-manrope"
                    >
                      Отмена
                    </button>
                    <button
                      onClick={handleLogout}
                      className="px-6 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105 active:scale-90 transform font-manrope relative overflow-hidden group"
                    >
                      <span className="relative z-10">Выйти</span>
                      <span className="absolute inset-0 bg-red-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  // Десктопная версия (обычная)
  return (
    <div className="hidden md:flex w-64 bg-white border-r border-gray-200 flex-col h-screen transition-all duration-300 ease-in-out overflow-hidden">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-gray-100">
        <Link href="/" className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.svg"
              alt="Urist"
              className="w-6 h-6"
            />
            <h1 className="text-xl font-bold text-gray-900 font-manrope">
              Urist
            </h1>
          </div>
          <button 
            onClick={() => setIsCollapsed(true)}
            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all duration-300 flex items-center justify-center group"
          >
            <img
              src="/swipe.svg"
              alt="Swipe"
              className="w-5 h-5 transition-transform duration-300 group-hover:scale-110"
            />
          </button>
        </Link>
      </div>

      {/* Search */}
      <div className="px-4 py-4 border-b border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-black" size={18} />
          <input
            type="text"
            placeholder="Поиск"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-gray-100 rounded-full text-sm text-gray-900 placeholder-gray-600 focus:outline-none focus:ring-1 focus:ring-gray-300 focus:bg-gray-50 transition-all border border-gray-200"
          />
          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-500 font-medium">
            ⌘K
          </span>
        </div>
      </div>

      {/* Navigation Menu - Фиксированный */}
      <div className="px-3 py-3 border-b border-gray-100">
        <div className="space-y-1">
          <Link
            href="/"
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
              pathname === '/'
                ? 'bg-gray-100 text-gray-900 font-medium'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <MessageSquare size={20} className={pathname === '/' ? 'text-gray-900' : 'text-gray-500'} />
            <span className="text-sm font-medium">Новый Чат</span>
          </Link>
        </div>
      </div>

      {/* Recent Chats - История всегда открыта, скроллируемая */}
      <div className="flex-1 flex flex-col overflow-hidden px-3">
        {/* Заголовок "История" - фиксированный */}
        <div className="flex items-center gap-2 py-4 flex-shrink-0">
          <RotateCcw className="w-4 h-4 text-gray-600 cursor-pointer hover:text-gray-900 transition-colors" onClick={fetchChats} />
          <h3 className="text-sm font-medium text-gray-900">История</h3>
        </div>

        {/* Список чатов - скроллируемый */}
        {chats.length > 0 && (
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="space-y-0 border-l border-gray-200 pl-3">
              {(() => {
                // Фильтруем чаты по поисковому запросу
                const filteredChats = searchQuery.trim()
                  ? chats.filter(chat => 
                      chat.title.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                  : chats;
                
                // Если нет результатов поиска, показываем сообщение
                if (searchQuery.trim() && filteredChats.length === 0) {
                  return (
                    <div className="py-8 text-center animate-slideInFromTop">
                      <p className="text-sm text-gray-500">Ничего не найдено</p>
                    </div>
                  );
                }
                
                const groupedChats = groupChatsByDate(filteredChats);
                // Сортируем группы по дате: Сегодня -> Вчера -> X дня назад -> Месяцы
                const dateKeys = Object.keys(groupedChats).sort((a, b) => {
                  // Приоритет: Сегодня -> Вчера -> X дня назад -> Месяцы
                  const priority: { [key: string]: number } = {
                    'Сегодня': 1,
                    'Вчера': 2,
                  };
                  
                  const priorityA = priority[a] || (a.includes('дня назад') ? 3 : 4);
                  const priorityB = priority[b] || (b.includes('дня назад') ? 3 : 4);
                  
                  if (priorityA !== priorityB) {
                    return priorityA - priorityB;
                  }
                  
                  // Если оба месяца, сортируем по дате (новые сверху)
                  if (priorityA === 4) {
                    // Находим самый новый чат в каждой группе
                    const newestA = Math.max(...groupedChats[a].map(chat => 
                      new Date(chat.updatedAt || chat.createdAt).getTime()
                    ));
                    const newestB = Math.max(...groupedChats[b].map(chat => 
                      new Date(chat.updatedAt || chat.createdAt).getTime()
                    ));
                    return newestB - newestA; // Новые сверху
                  }
                  
                  return 0;
                });
                
                return dateKeys.map((date, dateIndex) => (
                  <div key={date} className="mb-4" style={{ 
                    animation: searchQuery.trim() ? `slideInFromTop 0.3s ease-out ${dateIndex * 0.05}s both` : 'none'
                  }}>
                    <h5 className="text-xs font-medium text-gray-500 mb-2">{date}</h5>
                    <div className="space-y-0">
                      {groupedChats[date].map((chat, chatIndex) => {
                        const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
                        const chatId = urlParams?.get('chatId');
                        const isActive = chatId === chat.id || (pathname === '/dashboard' && !chatId && chat.id === chats[0]?.id);
                        return (
                          <button
                            key={chat.id}
                            type="button"
                            style={{
                              animation: searchQuery.trim() 
                                ? `slideInFromTop 0.3s ease-out ${(dateIndex * 0.05) + (chatIndex * 0.03)}s both`
                                : 'none',
                              opacity: searchQuery.trim() ? 0 : 1
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              if (chatId === chat.id && pathname === '/dashboard') {
                                console.log('[Sidebar] Already on this chat, skipping');
                                return;
                              }
                              const targetUrl = `/dashboard?chatId=${chat.id}`;
                              console.log('[Sidebar] ✅ Clicking chat:', chat.id, 'Navigating to:', targetUrl);
                              
                              // Используем window.location для полной перезагрузки - это гарантирует загрузку чата
                              window.location.href = targetUrl;
                              if (onMobileClose) onMobileClose();
                            }}
                            className={`w-full text-left px-3 py-2.5 text-sm rounded-lg transition-colors block ${
                              isActive
                                ? 'bg-gray-100 text-gray-900'
                                : 'text-gray-700 hover:bg-gray-50'
                            }`}
                            title={chat.title}
                          >
                            {chat.title.length > 35 ? `${chat.title.substring(0, 35)}...` : chat.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        )}
      </div>

      {/* User Profile */}
      <div className="px-4 py-3 border-t border-gray-100 bg-white">
        {user && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-10 h-10 rounded-full overflow-hidden border-[3px] border-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Avatar
                  name={user.name || user.email || 'User'}
                  variant="marble"
                  size={40}
                  colors={AVATAR_COLORS}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-500 truncate">Профиль</p>
              </div>
            </div>
            <button
              onClick={handleLogoutClick}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0 ml-2"
              aria-label="Выйти"
            >
              <LogOut size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Модальное окно подтверждения выхода */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Blur фон с анимацией */}
          <div 
            className={`absolute inset-0 bg-black/40 backdrop-blur-md transition-opacity duration-300 ${
              isClosing ? 'opacity-0' : 'opacity-100 animate-fadeIn'
            }`}
            onClick={handleCloseModal}
          />
          
          {/* Модальное окно с анимацией */}
          <div 
            className={`relative bg-white shadow-2xl max-w-md w-full mx-4 z-10 transition-all duration-300 ${
              isClosing ? 'animate-slideDown opacity-0' : 'animate-slideUp opacity-100'
            }`}
            style={{ borderRadius: '32px' }}
          >
            <div className="p-8">
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2 font-manrope">
                  Выход из аккаунта
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed font-manrope">
                  Вы уверены, что хотите выйти из аккаунта?
                </p>
              </div>
              
              <div className="flex gap-3 justify-end">
                <button
                  onClick={handleCloseModal}
                  className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all duration-200 font-manrope"
                >
                  Отмена
                </button>
                <button
                  onClick={handleLogout}
                  className="px-6 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105 active:scale-90 transform font-manrope relative overflow-hidden group"
                >
                  <span className="relative z-10">Выйти</span>
                  <span className="absolute inset-0 bg-red-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

