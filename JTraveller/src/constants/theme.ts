/**
 * Design Tokens
 * 参照 Architecture.md 第 6.1.1 节
 */

export const COLORS = {
  // 浅色模式 - 气球插画风格：薰衣草、淡粉、青绿、暖金
  light: {
    primary: '#D4AF37',      // 暖金（气球装饰色）
    secondary: '#B8E4E2',    // 青绿（天空过渡色）
    background: '#FAFAFA',   // 浅灰白
    surface: '#FFFFFF',      // 卡片色
    textPrimary: '#4A3F5C',  // 深紫灰（易读）
    textSecondary: '#6B5B7A',
    textHint: '#9B8BA8',
    border: '#E2D1F9',       // 薰衣草淡色
    success: '#27AE60',
    warning: '#F2994A',
    error: '#EB5757',
  },
  // 深色模式
  dark: {
    primary: '#D4AF37',
    secondary: '#B8E4E2',
    background: '#1A1625',
    surface: '#2A2438',
    textPrimary: '#F0F0F0',
    textSecondary: '#AAAAAA',
    textHint: '#666666',
    border: '#3D3550',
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
