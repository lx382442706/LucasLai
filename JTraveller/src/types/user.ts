export interface UserPreferences {
  travelStyle: 'budget' | 'quality' | 'luxury' | 'adventure' | 'culture';
  interests: string[]; // ['美食', '文化', '自然', '购物', '亲子']
  avgBudgetPerDay: number;
  defaultCurrency: string; // 'CNY' | 'USD' | 'EUR' ...
  preferredLanguage: string;
}

export interface User {
  id: string;
  phone: string; // AES-256 加密存储
  nickname: string;
  avatar: string; // 本地文件路径或 URL
  preferences: UserPreferences;
  createdAt: number;
  updatedAt: number;
}
