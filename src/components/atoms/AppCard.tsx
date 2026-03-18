import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface AppCardProps extends ViewProps {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  shadow?: 'none' | 'sm' | 'card' | 'lg';
  borderRadius?: number;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  padding = 'md',
  shadow = 'card',
  borderRadius,
  style,
  ...props
}) => {
  const { theme, colors } = useTheme();

  const cardStyle = {
    backgroundColor: colors.surface,
    borderRadius: borderRadius || theme.radius.md,
    padding: padding === 'none' ? 0 : theme.spacing[padding],
    ...theme.shadows[shadow],
  };

  return (
    <View style={[cardStyle, style]} {...props}>
      {children}
    </View>
  );
};
