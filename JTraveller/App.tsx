import './global.css';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Sentry from '@sentry/react-native';
import { DatabaseProvider } from '@nozbe/watermelondb/DatabaseProvider';
import { database, isWatermelonDatabaseEnabled } from './src/database';
import { ThemeProvider } from './src/theme/ThemeProvider';
import { ToastProvider } from './src/components/global/Toast';
import { AppErrorBoundary } from './src/components/global/AppErrorBoundary';
import { RootNavigator } from './src/navigation/RootNavigator';
import { registerRootComponent } from 'expo';
import { ServiceFactory } from './src/services/ServiceFactory';
import { runSelfTest } from './src/utils/SelfTest';

Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  debug: __DEV__,
  environment: process.env.EXPO_PUBLIC_ENV,
});

// 忽略特定第三方库的废弃警告
LogBox.ignoreLogs([
  'Support for defaultProps will be removed from function components',
  'CountryModal: Support for defaultProps',
]);

const App = () => {
  useEffect(() => {
    console.log(`Current Environment: ${process.env.EXPO_PUBLIC_ENV}`);
    // 初始化服务工厂
    ServiceFactory.getPOIService();
    // 运行自我验证测试
    if (__DEV__) {
      runSelfTest();
    }
    // 测试 Sentry 错误上报
    Sentry.captureException(new Error('Sentry Test Error from JTraveller Setup'));
  }, []);

  const tree = (
    <ThemeProvider>
      <ToastProvider>
        <RootNavigator />
      </ToastProvider>
    </ThemeProvider>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppErrorBoundary>
          {isWatermelonDatabaseEnabled && database ? (
            <DatabaseProvider database={database}>{tree}</DatabaseProvider>
          ) : (
            tree
          )}
        </AppErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

const SentryApp = Sentry.wrap(App);
registerRootComponent(SentryApp);

export default SentryApp;
