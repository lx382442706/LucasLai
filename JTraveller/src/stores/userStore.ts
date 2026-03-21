import { create } from 'zustand';
import { User, UserPreferences } from '../types/user';
import { ServiceFactory } from '../services/ServiceFactory';

interface UserState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  
  // Async Actions
  login: (phone: string, code: string) => Promise<void>;
  logout: (phone: string) => Promise<void>;
  checkSession: () => Promise<void>;
  updatePreferences: (preferences: Partial<UserPreferences>) => Promise<void>;
  updateProfile: (updates: Partial<Pick<User, 'nickname' | 'avatar'>>) => Promise<void>;
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  login: async (phone, code) => {
    set({ isLoading: true, error: null });
    try {
      const authService = ServiceFactory.getAuthService();
      const session = await authService.verifyOTP(phone, code);
      set({ user: session.user, isAuthenticated: true, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || '登录失败', isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      const authService = ServiceFactory.getAuthService();
      await authService.signOut();
      set({ user: null, isAuthenticated: false, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || '退出失败', isLoading: false });
    }
  },

  checkSession: async () => {
    set({ isLoading: true });
    try {
      const authService = ServiceFactory.getAuthService();
      const session = await authService.getSession();
      if (session) {
        set({ user: session.user, isAuthenticated: true });
      } else {
        set({ user: null, isAuthenticated: false });
      }
    } catch (error) {
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  updatePreferences: async (preferences) => {
    const currentUser = get().user;
    if (!currentUser) return;

    set({ isLoading: true });
    try {
      const authService = ServiceFactory.getAuthService();
      const newPreferences = { ...currentUser.preferences, ...preferences };
      const updatedUser = await authService.updateUserPreferences(newPreferences);
      set({ user: updatedUser, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || '更新偏好失败', isLoading: false });
      throw error;
    }
  },

  updateProfile: async (updates) => {
    const currentUser = get().user;
    if (!currentUser) return;

    set({ isLoading: true });
    try {
      const authService = ServiceFactory.getAuthService();
      const updatedUser = await authService.updateProfile(updates);
      set({ user: updatedUser, isLoading: false });
    } catch (error: any) {
      set({ error: error.message || '更新资料失败', isLoading: false });
      throw error;
    }
  },
}));
