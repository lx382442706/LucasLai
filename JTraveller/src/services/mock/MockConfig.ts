// src/services/mock/MockConfig.ts

// 模拟开关，通常在 .env 文件中配置，这里提供默认逻辑
export const USE_MOCK = __DEV__ && (process.env.EXPO_PUBLIC_USE_MOCK !== 'false');
export const USE_SAMPLE_CACHE = __DEV__ && (process.env.EXPO_PUBLIC_USE_SAMPLE_CACHE !== 'false');
export const UX_MOCK = __DEV__ && (process.env.EXPO_PUBLIC_UX_MOCK !== 'false');

export const MOCK_DELAYS = {
  xhsParser: 3000,
  poiSearch: 500,
  auth: 1000,
  routePlanning: 1500,
};

/**
 * 模拟网络延迟
 */
export const simulateDelay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
