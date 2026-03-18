import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../constants/theme';

interface AppDividerProps {
  orientation?: 'horizontal' | 'vertical';
  style?: ViewStyle;
}

export const AppDivider: React.FC<AppDividerProps> = ({
  orientation = 'horizontal',
  style,
}) => {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.divider,
        { backgroundColor: colors.border },
        orientation === 'horizontal' ? styles.horizontal : styles.vertical,
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  divider: {
    opacity: 0.5,
  },
  horizontal: {
    height: 1,
    width: '100%',
    marginVertical: SPACING.sm,
  },
  vertical: {
    width: 1,
    height: '100%',
    marginHorizontal: SPACING.sm,
  },
});
