import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Message, Chat } from '@/types';

interface ChatState {
  user: User | null;
  currentChat: Chat | null;
  chats: Chat[];
  messages: Message[];
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setCurrentChat: (chat: Chat | null) => void;
  addMessage: (message: Message) => void;
  setMessages: (messages: Message[]) => void;
  addChat: (chat: Chat) => void;
  setChats: (chats: Chat[]) => void;
  setLoading: (loading: boolean) => void;
  clearChat: () => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      user: null,
      currentChat: null,
      chats: [],
      messages: [],
      isLoading: false,
      
      setUser: (user) => set({ user }),
      
      setCurrentChat: (chat) => set({ currentChat: chat, messages: chat?.messages || [] }),
      
      addMessage: (message) =>
        set((state) => ({
          messages: [...state.messages, message],
          currentChat: state.currentChat
            ? {
                ...state.currentChat,
                messages: [...state.currentChat.messages, message],
                updatedAt: new Date().toISOString(),
              }
            : null,
        })),
      
      setMessages: (messages) => set({ messages }),
      
      addChat: (chat) =>
        set((state) => ({
          chats: [chat, ...state.chats],
        })),
      
      setChats: (chats) => set({ chats }),
      
      setLoading: (isLoading) => set({ isLoading }),
      
      clearChat: () =>
        set({
          currentChat: null,
          messages: [],
        }),
    }),
    {
      name: 'chat-storage',
      partialize: (state) => ({
        user: state.user,
        chats: state.chats,
        currentChat: state.currentChat,
      }),
    }
  )
);

