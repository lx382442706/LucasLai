import { AuthService, AuthSession } from './AuthService';
import { User, UserPreferences } from '../../types/user';

export class RealAuthService implements AuthService {
  async sendOTP(phone: string): Promise<boolean> {
    // TODO: 实现 Supabase Auth sendOtp
    console.log(`[RealAuthService] Sending OTP to ${phone}`);
    throw new Error('RealAuthService not implemented');
  }

  async verifyOTP(phone: string, code: string): Promise<AuthSession> {
    // TODO: 实现 Supabase Auth verifyOtp
    throw new Error('RealAuthService not implemented');
  }

  async getSession(): Promise<AuthSession | null> {
    // TODO: 实现 Supabase Auth getSession
    return null;
  }

  async signOut(): Promise<void> {
    // TODO: 实现 Supabase Auth signOut
  }

  async updateUserPreferences(preferences: UserPreferences): Promise<User> {
    // TODO: 实现 Supabase Database update
    throw new Error('RealAuthService not implemented');
  }

  async updateProfile(_updates: Partial<Pick<User, 'nickname' | 'avatar'>>): Promise<User> {
    throw new Error('RealAuthService not implemented');
  }
}
