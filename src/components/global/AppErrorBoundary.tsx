import React from 'react';
import { View, StyleSheet } from 'react-native';
import ErrorBoundary from 'react-native-error-boundary';
import * as Sentry from '@sentry/react-native';
import { AppText } from '../atoms/AppText';
import { AppButton } from '../atoms/AppButton';
import { SPACING } from '../../constants/theme';

const ErrorFallback = (props: { error: Error; resetError: () => void }) => {
  React.useEffect(() => {
    Sentry.captureException(props.error);
  }, [props.error]);

  return (
    <View style={styles.container}>
      <AppText variant="h2">哎呀，出错了</AppText>
      <AppText style={styles.errorText} color="#666">
        {props.error.toString()}
      </AppText>
      <AppButton onPress={props.resetError} style={styles.button}>
        重试
      </AppButton>
    </View>
  );
};

export const AppErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ErrorBoundary FallbackComponent={ErrorFallback}>{children}</ErrorBoundary>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorText: {
    marginVertical: SPACING.lg,
    textAlign: 'center',
  },
  button: {
    width: '100%',
  },
});
