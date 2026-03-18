declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_ENV: 'development' | 'production' | 'test';
    EXPO_PUBLIC_SENTRY_DSN: string;
  }
}
