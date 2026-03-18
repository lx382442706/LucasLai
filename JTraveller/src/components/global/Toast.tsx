import React, { createContext, useContext, useState, useCallback } from 'react';
import { StyleSheet, Animated } from 'react-native';
import { AppText } from '../atoms/AppText';
import { AppIcon } from '../atoms/AppIcon';
import { useAppTheme } from '../../theme/ThemeProvider';
import { ROUNDNESS, SPACING } from '../../constants/theme';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastContextType {
  show: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [type, setType] = useState<ToastType>('info');
  const [opacity] = useState(new Animated.Value(0));

  const show = useCallback((msg: string, t: ToastType = 'info') => {
    setMessage(msg);
    setType(t);
    setVisible(true);
    
    Animated.sequence([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  }, [opacity]);

  const getIcon = () => {
    switch (type) {
      case 'success': return 'check-circle';
      case 'error': return 'alert-circle';
      case 'warning': return 'alert';
      default: return 'information';
    }
  };

  const getBgColor = (colors: any) => {
    switch (type) {
      case 'success': return colors.success;
      case 'error': return colors.error;
      case 'warning': return colors.warning;
      default: return colors.textSecondary;
    }
  };

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <ToastContent visible={visible} opacity={opacity} getBgColor={getBgColor} getIcon={getIcon} message={message} />
    </ToastContext.Provider>
  );
};

const ToastContent = ({ visible, opacity, getBgColor, getIcon, message }: any) => {
  const { colors } = useAppTheme();
  return visible ? (
    <Animated.View style={[styles.container, { opacity, backgroundColor: getBgColor(colors) }]}>
      <AppIcon name={getIcon()} size={20} color="#FFFFFF" />
      <AppText style={styles.text} color="#FFFFFF">{message}</AppText>
    </Animated.View>
  ) : null;
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 50,
    left: SPACING.xl,
    right: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: ROUNDNESS.cardSmall,
    elevation: 5,
    zIndex: 9999,
  },
  text: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
});
