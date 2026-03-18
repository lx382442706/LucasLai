import React from 'react';
import { View, StyleSheet, Text, Pressable } from 'react-native';
import ErrorBoundary from 'react-native-error-boundary';
import * as Sentry from '@sentry/react-native';
import { SPACING } from '../../constants/theme';
import { useAppTheme } from '../../theme/ThemeProvider';

const ErrorFallback = (props: { error: Error; resetError: () => void }) => {
  const { colors } = useAppTheme();
  React.useEffect(() => {
    Sentry.captureException(props.error);
  }, [props.error]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>哎呀，出错了</Text>
      <Text style={styles.errorText}>
        {props.error.toString()}
      </Text>
      <Pressable 
        onPress={props.resetError} 
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.primary, opacity: pressed ? 0.7 : 1 }
        ]}
      >
        <Text style={styles.buttonText}>重试</Text>
      </Pressable>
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
    backgroundColor: '#FAFAFA',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: SPACING.md,
  },
  errorText: {
    marginVertical: SPACING.lg,
    textAlign: 'center',
    color: '#666666',
    fontSize: 14,
  },
  button: {
    width: '100%',
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.xl,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
