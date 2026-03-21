import React from 'react';
import { Card, CardProps } from 'react-native-paper';
import { StyleSheet } from 'react-native';
import { ROUNDNESS, SHADOWS } from '../../constants/theme';
import { useAppTheme } from '../../theme/ThemeProvider';

interface AppCardProps extends Omit<CardProps, 'mode'> {
  children: React.ReactNode;
  elevation?: 0 | 1 | 2 | 3 | 4 | 5;
  mode?: 'elevated' | 'outlined' | 'contained';
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  style,
  elevation = 0,
  mode = 'elevated',
  ...props
}) => {
  const { colors } = useAppTheme();
  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          ...SHADOWS.card,
        },
        style,
      ]}
      elevation={elevation}
      mode={mode as any}
      {...props}
    >
      {children}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: ROUNDNESS.cardLarge,
    overflow: 'hidden',
    padding: 24,
  },
});
