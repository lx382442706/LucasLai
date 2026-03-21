import { AuthService, AuthSession } from './AuthService';
import { User, UserPreferences } from '../../types/user';
import { simulateDelay, MOCK_DELAYS, UX_MOCK } from '../mock/MockConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SESSION_KEY = '@jtraveller_mock_session';

export class MockAuthService implements AuthService {
  private mockUser: User = {
    id: 'mock-user-123',
    phone: '+8613800000000',
    nickname: '旅行者',
    avatar: '',
    preferences: {
      travelStyle: 'quality',
      interests: [],
      avgBudgetPerDay: 500,
      defaultCurrency: 'CNY',
      preferredLanguage: 'zh-CN',
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  async sendOTP(phone: string): Promise<boolean> {
    if (UX_MOCK) await simulateDelay(MOCK_DELAYS.auth);
    console.log(`[MockAuthService] 向 ${phone} 发送验证码: 123456`);
    return true;
  }

  async verifyOTP(phone: string, code: string): Promise<AuthSession> {
    if (UX_MOCK) await simulateDelay(MOCK_DELAYS.auth);
    
    if (code !== '123456') {
      throw new Error('验证码错误');
    }

    const session: AuthSession = {
      user: { ...this.mockUser, phone },
      accessToken: 'mock-jwt-token',
      expiresAt: Date.now() + 3600 * 1000,
    };

    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  async getSession(): Promise<AuthSession | null> {
    const sessionStr = await AsyncStorage.getItem(SESSION_KEY);
    return sessionStr ? JSON.parse(sessionStr) : null;
  }

  async signOut(): Promise<void> {
    await AsyncStorage.removeItem(SESSION_KEY);
  }

  async updateUserPreferences(preferences: UserPreferences): Promise<User> {
    if (UX_MOCK) await simulateDelay(MOCK_DELAYS.auth);
    
    const session = await this.getSession();
    if (!session) throw new Error('未登录');

    const updatedUser = {
      ...session.user,
      preferences,
      updatedAt: Date.now(),
    };

    const updatedSession = { ...session, user: updatedUser };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));
    
    return updatedUser;
  }

  async updateProfile(updates: Partial<Pick<User, 'nickname' | 'avatar'>>): Promise<User> {
    if (UX_MOCK) await simulateDelay(MOCK_DELAYS.auth);

    const session = await this.getSession();
    if (!session) throw new Error('未登录');

    const updatedUser = {
      ...session.user,
      ...updates,
      updatedAt: Date.now(),
    };

    const updatedSession = { ...session, user: updatedUser };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession));

    return updatedUser;
  }
}
