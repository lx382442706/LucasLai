import React from 'react';
import { TouchableOpacity, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { useAppTheme } from '../../theme/ThemeProvider';
import { ROUNDNESS, SPACING } from '../../constants/theme';

interface AppTagProps {
  label: string;
  selected?: boolean;
  onToggle?: () => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const AppTag: React.FC<AppTagProps> = ({
  label,
  selected,
  onToggle,
  style,
  textStyle,
}) => {
  const { colors } = useAppTheme();

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onToggle}
      style={[
        styles.tag,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
        style,
      ]}
    >
      <AppText
        variant="label"
        color={selected ? '#FFFFFF' : colors.textSecondary}
        style={[{ fontSize: 14, textAlign: 'center' }, textStyle]}
        numberOfLines={2}
      >
        {label}
      </AppText>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.md,
    borderRadius: ROUNDNESS.tag,
    borderWidth: 1,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
});
