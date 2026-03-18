import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { useAppTheme } from '../../theme/ThemeProvider';

interface AppBadgeProps {
  children?: React.ReactNode;
  color?: string;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export const AppBadge: React.FC<AppBadgeProps> = ({
  children,
  color,
  size = 'md',
  style,
}) => {
  const { colors } = useAppTheme();
  
  const badgeSize = size === 'sm' ? 16 : 24;
  const fontSize = size === 'sm' ? 10 : 12;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: color || colors.primary,
          minWidth: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
        },
        style,
      ]}
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <View style={styles.textContainer}>
          <AppText
            variant="label"
            style={{
              color: '#FFFFFF',
              fontSize: fontSize,
              fontWeight: 'bold',
            }}
          >
            {children}
          </AppText>
        </View>
      ) : (
        children
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
