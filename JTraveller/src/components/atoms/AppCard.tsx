import React from 'react';
import { Card, CardProps } from 'react-native-paper';
import { StyleSheet } from 'react-native';
import { ROUNDNESS } from '../../constants/theme';

interface AppCardProps extends Omit<CardProps, 'mode'> {
  children: React.ReactNode;
  elevation?: 0 | 1 | 2 | 3 | 4 | 5;
  mode?: 'elevated' | 'outlined' | 'contained';
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  style,
  elevation = 1,
  mode = 'elevated',
  ...props
}) => {
  return (
    <Card style={[styles.card, style]} elevation={elevation} mode={mode as any} {...props}>
      {children}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: ROUNDNESS.cardLarge,
    overflow: 'hidden',
  },
});
