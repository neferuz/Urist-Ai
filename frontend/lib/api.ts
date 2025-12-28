import { Message, Chat, User, AuthResponse, ApiError } from '@/types';

// Get API URL - в браузере process.env доступен только для NEXT_PUBLIC_ переменных
const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    // Клиентская сторона
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  }
  // Серверная сторона
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
};

const API_BASE_URL = getApiBaseUrl();

async function fetchWithAuth<T>(
  endpoint: string,
  options: RequestInit = {},
  requireAuth: boolean = true
): Promise<T> {
  const token = localStorage.getItem('token');
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  if (requireAuth && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    console.log('[API] Making request to:', url);
    const response = await fetch(url, {
    ...options,
    headers,
      mode: 'cors',
  });

  if (!response.ok) {
      console.error('[API] Error response:', { status: response.status, statusText: response.statusText, url });
      let errorMessage = 'Произошла ошибка';
      try {
        const errorData = await response.json();
        errorMessage = errorData.detail || errorData.message || errorMessage;
      } catch (e) {
        errorMessage = `Ошибка ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
  }

    return await response.json();
      } catch (error: any) {
        if (error instanceof TypeError && error.message.includes('fetch')) {
          console.error('[API] Network error:', error);
          throw new Error('Не удалось подключиться к серверу. Проверьте, что бэкенд запущен на http://localhost:8000');
        }
        throw error;
      }
}

// Auth API
export const authApi = {
  login: async (email: string, password: string): Promise<AuthResponse> => {
    return fetchWithAuth<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false);
  },

  register: async (
    name: string,
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    return fetchWithAuth<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }, false);
  },

  logout: async (): Promise<void> => {
    await fetchWithAuth('/auth/logout', { method: 'POST' });
    localStorage.removeItem('token');
  },

  getCurrentUser: async (): Promise<User> => {
    return fetchWithAuth<User>('/auth/me');
  },

  oauth: async (provider: string, token: string, email?: string, name?: string): Promise<AuthResponse> => {
    return fetchWithAuth<AuthResponse>('/auth/oauth', {
      method: 'POST',
      body: JSON.stringify({ provider, token, email, name }),
    }, false);
  },
};

// Chat API
export const chatApi = {
  sendMessage: async (content: string, chatId?: string): Promise<Message> => {
    return fetchWithAuth<Message>('/chat/message', {
      method: 'POST',
      body: JSON.stringify({ content, chatId }),
    });
  },

  getChats: async (): Promise<Chat[]> => {
    return fetchWithAuth<Chat[]>('/chat/chats');
  },

  getChat: async (chatId: string): Promise<Chat> => {
    return fetchWithAuth<Chat>(`/chat/${chatId}`);
  },

  createChat: async (title?: string): Promise<Chat> => {
    return fetchWithAuth<Chat>('/chat/create', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },

  deleteChat: async (chatId: string): Promise<void> => {
    return fetchWithAuth(`/chat/${chatId}`, { method: 'DELETE' });
  },

  suggestQuestion: async (userMessage: string, aiResponse?: string): Promise<{ question: string }> => {
    return fetchWithAuth<{ question: string }>('/chat/suggest-question', {
      method: 'POST',
      body: JSON.stringify({ userMessage, aiResponse }),
    });
  },
};

// Admin API
export const adminApi = {
  getStats: async (): Promise<{
    totalUsers: number;
    totalChats: number;
    activeUsers: number;
    totalMessages: number;
  }> => {
    return fetchWithAuth('/admin/stats');
  },

  getUsers: async (): Promise<User[]> => {
    return fetchWithAuth<User[]>('/admin/users');
  },

  getUser: async (userId: string): Promise<User> => {
    return fetchWithAuth<User>(`/admin/users/${userId}`);
  },
};

