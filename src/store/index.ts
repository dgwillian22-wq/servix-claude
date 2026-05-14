import { create } from 'zustand';
import { persist } from 'zustand/middleware';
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

  // Persisted across page reload
  swipedIds: string[];
  addSwiped: (id: string) => void;
  resetSwiped: () => void;

  // Monthly swipe/message counters for paywall
  monthlySwipes: number;
  monthlyMessages: number;
  counterMonth: string; // "2026-05" — resets when month changes
  incrementSwipe: () => void;
  incrementMessage: () => void;

  cachedChats: Chat[];
  setCachedChats: (chats: Chat[]) => void;

  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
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

      swipedIds: [],
      addSwiped: (id) => set((s) => ({ swipedIds: [...s.swipedIds, id] })),
      resetSwiped: () => set({ swipedIds: [] }),

      monthlySwipes: 0,
      monthlyMessages: 0,
      counterMonth: currentMonth(),

      incrementSwipe: () => set((s) => {
        const month = currentMonth();
        const reset = s.counterMonth !== month;
        return {
          monthlySwipes: reset ? 1 : s.monthlySwipes + 1,
          monthlyMessages: reset ? 0 : s.monthlyMessages,
          counterMonth: month,
        };
      }),

      incrementMessage: () => set((s) => {
        const month = currentMonth();
        const reset = s.counterMonth !== month;
        return {
          monthlyMessages: reset ? 1 : s.monthlyMessages + 1,
          monthlySwipes: reset ? 0 : s.monthlySwipes,
          counterMonth: month,
        };
      }),

      cachedChats: [],
      setCachedChats: (chats) => set({ cachedChats: chats }),

      theme: 'dark',
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
    }),
    {
      name: 'servix-store',
      partialize: (s) => ({
        // swipedIds NOT persisted — resets on reload so profiles reappear
        monthlySwipes: s.monthlySwipes,
        monthlyMessages: s.monthlyMessages,
        counterMonth: s.counterMonth,
        theme: s.theme,
      }),
    }
  )
);
