/**
 * Design Tokens
 * 参照 Architecture.md 第 6.1.1 节
 */

export const COLORS = {
  // 浅色模式
  light: {
    primary: '#FF6B35',      // 旅行热情橙
    secondary: '#2D9CDB',    // 天空蓝
    background: '#FAFAFA',   // 浅灰白
    surface: '#FFFFFF',      // 卡片色
    textPrimary: '#1A1A1A',
    textSecondary: '#666666',
    textHint: '#AAAAAA',
    border: '#EBEBEB',
    success: '#27AE60',      // 必去绿
    warning: '#F2994A',      // 候选黄橙
    error: '#EB5757',        // 排除红
  },
  // 深色模式
  dark: {
    primary: '#FF6B35',
    secondary: '#2D9CDB',
    background: '#121212',
    surface: '#1E1E1E',
    textPrimary: '#F0F0F0',
    textSecondary: '#AAAAAA',
    textHint: '#666666',
    border: '#333333',
    success: '#27AE60',
    warning: '#F2994A',
    error: '#EB5757',
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

export const ROUNDNESS = {
  input: 4,
  cardSmall: 8,
  tag: 12,
  cardLarge: 16,
  bottomSheet: 24,
  pill: 999,
};

export const TYPOGRAPHY = {
  h1: {
    fontSize: 28,
    fontWeight: 'bold' as const,
  },
  h2: {
    fontSize: 22,
    fontWeight: 'bold' as const,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600' as const, // SemiBold
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontSize: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '500' as const, // Medium
  },
};
