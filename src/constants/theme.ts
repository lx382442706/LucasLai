// src/constants/theme.ts
export const theme = {
  // 色彩系统（浅色/深色双主题）
  colors: {
    light: {
      primary: '#FF6B35',        // 主品牌橙色
      secondary: '#004E89',      // 辅助深蓝
      accent: '#F7B801',         // 强调黄色
      surface: '#FFFFFF',        // 卡片背景
      background: '#F7F9FB',     // 页面背景
      text: '#1A1A1A',           // 主文本
      textSecondary: '#6B7280',  // 次要文本
      textTertiary: '#9CA3AF',   // 三级文本
      border: '#E5E7EB',         // 边框
      divider: '#F3F4F6',        // 分割线
      success: '#10B981',
      warning: '#F59E0B',
      error: '#EF4444',
      info: '#3B82F6',
    },
    dark: {
      primary: '#FF8A5B',
      secondary: '#0077B6',
      accent: '#FFD60A',
      surface: '#1F2937',
      background: '#111827',
      text: '#F9FAFB',
      textSecondary: '#D1D5DB',
      textTertiary: '#9CA3AF',
      border: '#374151',
      divider: '#1F2937',
      success: '#34D399',
      warning: '#FBBF24',
      error: '#F87171',
      info: '#60A5FA',
    }
  },
  
  // 圆角系统
  radius: {
    xs: 4,    // 标签
    sm: 8,    // 小组件（按钮、输入框）
    md: 12,   // 卡片
    lg: 16,   // 底部弹窗
    xl: 24,   // 全屏模态
    full: 999, // 完全圆形
  },
  
  // 卡片阴影（Neo-Minimalism特征：轻微阴影）
  shadows: {
    none: {},
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
    cardHover: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 5,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
    },
  },
  
  // 间距系统（严格8倍数）
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    xxxxl: 48,
  },
  
  // 字体系统
  typography: {
    h1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 36 },
    h2: { fontSize: 24, fontWeight: '600' as const, lineHeight: 32 },
    h3: { fontSize: 20, fontWeight: '600' as const, lineHeight: 28 },
    body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
    bodyBold: { fontSize: 16, fontWeight: '600' as const, lineHeight: 24 },
    caption: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
    label: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
  },
};

export type Theme = typeof theme;
export type ColorTheme = typeof theme.colors.light;
