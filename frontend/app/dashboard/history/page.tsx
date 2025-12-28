'use client';

import React, { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Sidebar } from '@/components/layout/Sidebar';
import { chatApi } from '@/lib/api';
import { Chat } from '@/types';
import { RotateCcw } from 'lucide-react';
import Link from 'next/link';

export default function HistoryPage() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchChats = async () => {
    try {
      setLoading(true);
      const userChats = await chatApi.getChats();
      setChats(userChats);
    } catch (error) {
      console.error('Error fetching chats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChats();
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Сегодня';
    if (diffDays === 1) return 'Вчера';
    if (diffDays < 7) return `${diffDays} дня назад`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} недели назад`;
    
    const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 
                       'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    return monthNames[date.getMonth()];
  };

  const groupChatsByDate = (chats: Chat[]) => {
    const groups: { [key: string]: Chat[] } = {};
    
    chats.forEach(chat => {
      const date = formatDate(chat.updatedAt || chat.createdAt);
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(chat);
    });
    
    return groups;
  };

  const groupedChats = groupChatsByDate(chats);
  const dateKeys = Object.keys(groupedChats);

  return (
    <ProtectedRoute>
      <div className="flex h-screen bg-white">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden bg-gray-900">
          <div className="flex-1 overflow-y-auto px-6 py-8">
            <div className="max-w-4xl mx-auto">
              {/* Header */}
              <div className="flex items-center gap-3 mb-6">
                <RotateCcw 
                  className="w-5 h-5 text-white cursor-pointer hover:text-gray-300 transition-colors" 
                  onClick={fetchChats}
                />
                <h1 className="text-2xl font-semibold text-white">История</h1>
              </div>
              
              {/* Chat List */}
              {loading ? (
                <div className="text-white">Загрузка...</div>
              ) : chats.length === 0 ? (
                <div className="text-gray-400">У вас пока нет чатов</div>
              ) : (
                <div className="space-y-6">
                  {dateKeys.map((date) => (
                    <div key={date}>
                      <h2 className="text-sm font-medium text-gray-400 mb-3 uppercase">{date}</h2>
                      <div className="space-y-0">
                        {groupedChats[date].map((chat) => (
                          <Link
                            key={chat.id}
                            href={`/dashboard?chatId=${chat.id}`}
                            className="w-full text-left px-4 py-3.5 rounded-lg transition-colors block hover:bg-gray-800 group"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-base text-white font-normal group-hover:text-gray-200">
                                {chat.title}
                              </span>
                              <span className="text-sm text-gray-400 ml-4 font-normal">
                                {new Date(chat.updatedAt || chat.createdAt).toLocaleDateString('ru-RU', {
                                  day: 'numeric',
                                  month: 'long'
                                })}
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {chats.length > 0 && (
                <div className="mt-8 text-center">
                  <button className="text-sm text-gray-400 hover:text-gray-300 transition-colors">
                    Показать всё
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

