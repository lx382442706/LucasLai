import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Sentry from '@sentry/react-native';
import Config from 'react-native-config';
import { ThemeProvider } from './src/theme/ThemeProvider';
import { ToastProvider } from './src/components/global/Toast';
import { AppErrorBoundary } from './src/components/global/AppErrorBoundary';
import { ComponentGallery } from './src/screens/debug/ComponentGallery';

Sentry.init({
  dsn: Config.SENTRY_DSN,
  debug: __DEV__,
  environment: Config.ENV,
});

const App = () => {
  useEffect(() => {
    console.log(`Current Environment: ${Config.ENV}`);
    // 测试 Sentry 错误上报
    Sentry.captureException(new Error('Sentry Test Error from JTraveller Setup'));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppErrorBoundary>
          <ThemeProvider>
            <ToastProvider>
              <ComponentGallery />
            </ToastProvider>
          </ThemeProvider>
        </AppErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};

export default Sentry.wrap(App);
