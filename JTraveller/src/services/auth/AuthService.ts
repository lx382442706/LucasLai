import { User, UserPreferences } from '../../types/user';

export interface AuthSession {
  user: User;
  accessToken: string;
  expiresAt: number;
}

export interface AuthService {
  /**
   * 发送验证码
   * @param phone 手机号 (带国家前缀，如 +86138...)
   */
  sendOTP(phone: string): Promise<boolean>;

  /**
   * 验证验证码并登录
   * @param phone 手机号
   * @param code 6位验证码
   */
  verifyOTP(phone: string, code: string): Promise<AuthSession>;

  /**
   * 获取当前会话
   */
  getSession(): Promise<AuthSession | null>;

  /**
   * 退出登录
   */
  signOut(): Promise<void>;

  /**
   * 更新用户偏好
   */
  updateUserPreferences(preferences: UserPreferences): Promise<User>;

  /**
   * 更新头像、昵称等基础资料
   */
  updateProfile(updates: Partial<Pick<User, 'nickname' | 'avatar'>>): Promise<User>;
}
