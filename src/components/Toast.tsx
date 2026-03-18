import React, { useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { StyleSheet, Animated, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './atoms/AppText';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastHandle {
  show: (message: string, type?: ToastType, duration?: number) => void;
}

export const Toast = forwardRef<ToastHandle>((_, ref) => {
  const { theme, colors } = useTheme();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [type, setType] = useState<ToastType>('info');
  const opacity = useState(new Animated.Value(0))[0];

  const show = useCallback((msg: string, toastType: ToastType = 'info', duration: number = 3000) => {
    setMessage(msg);
    setType(toastType);
    setVisible(true);

    Animated.sequence([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(duration),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
    });
  }, [opacity]);

  useImperativeHandle(ref, () => ({
    show,
  }));

  if (!visible) return null;

  const getBackgroundColor = () => {
    switch (type) {
      case 'success': return colors.success;
      case 'error': return colors.error;
      case 'warning': return colors.warning;
      case 'info': return colors.info;
      default: return colors.info;
    }
  };

  return (
    <Animated.View 
      style={[
        styles.container, 
        { 
          backgroundColor: getBackgroundColor(),
          borderRadius: theme.radius.full,
          opacity,
          ...theme.shadows.lg,
        }
      ]}
    >
      <AppText style={styles.text} color="#FFFFFF">{message}</AppText>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 50,
    left: 20,
    right: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  text: {
    textAlign: 'center',
    fontWeight: '600',
  },
});
