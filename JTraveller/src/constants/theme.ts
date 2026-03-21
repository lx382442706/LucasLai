/**
 * Design Tokens
 * 极简风格：主色深灰 60%、辅助色浅灰 30%、强调色仅 10%（CTA 按钮）
 * 克制是高级感的关键
 */

export const COLORS = {
  // 浅色模式 - 深灰主色、浅灰背景、低饱和强调色
  light: {
    // Ins 感：浅薄荷绿背景 + 柔和主色（低饱和森绿）
    primary: '#4A8B7A',
    secondary: '#6B8A7E',
    background: '#EAF5F0',    // 浅绿灰底（类似 Ins 清爽感）
    surface: '#FAFDFB',       // 极浅绿白卡片
    textPrimary: '#1F2D28',
    textSecondary: '#5C6B65',
    textHint: '#8A9A93',
    border: '#D4E8DD',        // 薄荷色描边
    success: '#5B8A7A',
    warning: '#B59A5A',
    error: '#C75B5B',
  },
  // 深色模式
  dark: {
    primary: '#6B8A9C',
    secondary: '#9CA3AF',
    background: '#111827',
    surface: '#1F2937',
    textPrimary: '#F9FAFB',
    textSecondary: '#D1D5DB',
    textHint: '#9CA3AF',
    border: '#374151',
    success: '#6B9A8A',
    warning: '#C4A35A',
    error: '#D76B6B',
  },
};

/** 强调色预设：仅覆盖 primary / secondary，其余沿用 COLORS */
export const ACCENT_PRESETS = [
  {
    id: 'forest',
    label: '森绿',
    primaryLight: '#4A8B7A',
    secondaryLight: '#6B8A7E',
    primaryDark: '#6B8A9C',
    secondaryDark: '#8A9AAA',
  },
  {
    id: 'ocean',
    label: '海蓝',
    primaryLight: '#2563EB',
    secondaryLight: '#3B82F6',
    primaryDark: '#60A5FA',
    secondaryDark: '#93C5FD',
  },
  {
    id: 'coral',
    label: '珊瑚',
    primaryLight: '#C2410C',
    secondaryLight: '#EA580C',
    primaryDark: '#FB923C',
    secondaryDark: '#FDBA74',
  },
  {
    id: 'violet',
    label: '紫罗兰',
    primaryLight: '#6D28D9',
    secondaryLight: '#7C3AED',
    primaryDark: '#A78BFA',
    secondaryDark: '#C4B5FD',
  },
  {
    id: 'rose',
    label: '玫红',
    primaryLight: '#BE123C',
    secondaryLight: '#E11D48',
    primaryDark: '#FB7185',
    secondaryDark: '#FDA4AF',
  },
] as const;

export type AccentPresetId = (typeof ACCENT_PRESETS)[number]['id'];

export const DEFAULT_ACCENT_ID: AccentPresetId = 'forest';

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 28,
  xxl: 36,
  xxxl: 48,
  huge: 64,
};

export const ROUNDNESS = {
  input: 8,
  cardSmall: 12,
  tag: 16,
  cardLarge: 20,
  bottomSheet: 28,
  pill: 999,
};

/** 柔和阴影 shadow-sm 风格 */
export const SHADOWS = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardPressed: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
};

export const TYPOGRAPHY = {
  h1: {
    fontSize: 32,
    fontWeight: 'bold' as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: 'bold' as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 26,
  },
  body: {
    fontSize: 15,
    lineHeight: 24, // leading-relaxed
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
  },
  label: {
    fontSize: 11,
    fontWeight: '500' as const,
  },
};
