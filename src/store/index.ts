import { create } from 'zustand';
import type { User, Chat } from '../types';

interface AppState {
  currentUser: User | null;
  setCurrentUser: (u: User | null) => void;

  activeTab: string;
  setActiveTab: (t: string) => void;

  openChatId: string | null;
  setOpenChatId: (id: string | null) => void;

  matchUser: User | null;
  setMatchUser: (u: User | null) => void;

  notifications: number;
  addNotification: () => void;
  clearNotifications: () => void;

  swipedIds: Set<string>;
  addSwiped: (id: string) => void;
  resetSwiped: () => void;

  // Cached chats list — avoids refetch on every Matches navigation
  cachedChats: Chat[];
  setCachedChats: (chats: Chat[]) => void;

  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export const useStore = create<AppState>((set) => ({
  currentUser: null,
  setCurrentUser: (u) => set({ currentUser: u }),

  activeTab: 'discover',
  setActiveTab: (t) => set({ activeTab: t }),

  openChatId: null,
  setOpenChatId: (id) => set({ openChatId: id }),

  matchUser: null,
  setMatchUser: (u) => set({ matchUser: u }),

  notifications: 0,
  addNotification: () => set((s) => ({ notifications: s.notifications + 1 })),
  clearNotifications: () => set({ notifications: 0 }),

  swipedIds: new Set(),
  addSwiped: (id) => set((s) => ({ swipedIds: new Set([...s.swipedIds, id]) })),
  resetSwiped: () => set({ swipedIds: new Set() }),

  cachedChats: [],
  setCachedChats: (chats) => set({ cachedChats: chats }),

  theme: 'dark',
  toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
}));
