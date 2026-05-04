import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppState {
  screen: string;
  setScreen: (screen: string) => void;
  user: any;
  setUser: (user: any) => void;
  tab: string;
  setTab: (tab: string) => void;
  isDark: boolean;
  toggleTheme: () => void;
  locationName: string;
  setLocationName: (loc: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      screen: 'splash',
      setScreen: (screen) => set({ screen }),
      user: null,
      setUser: (user) => set({ user }),
      tab: 'home',
      setTab: (tab) => set({ tab }),
      isDark: false,
      toggleTheme: () => set((state) => ({ isDark: !state.isDark })),
      locationName: 'Brasil',
      setLocationName: (locationName) => set({ locationName }),
    }),
    {
      name: 'servix-storage',
      partialize: (state) => ({ isDark: state.isDark, locationName: state.locationName }),
    }
  )
);
