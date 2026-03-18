import React from 'react';
import { 
  View, 
  TextInput, 
  TextInputProps, 
  StyleSheet, 
  ViewStyle 
} from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from './AppText';

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  error,
  containerStyle,
  leftIcon,
  rightIcon,
  style,
  ...props
}) => {
  const { theme, colors } = useTheme();

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <AppText variant="label" style={[styles.label, { color: colors.textSecondary }]}>
          {label}
        </AppText>
      )}
      <View 
        style={[
          styles.inputContainer, 
          { 
            backgroundColor: colors.background,
            borderColor: error ? colors.error : colors.border,
            borderRadius: theme.radius.sm,
            borderWidth: 1,
          }
        ]}
      >
        {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
        <TextInput
          style={[
            styles.input,
            { color: colors.text, ...theme.typography.body },
            style
          ]}
          placeholderTextColor={colors.textTertiary}
          {...props}
        />
        {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
      </View>
      {error && (
        <AppText variant="label" style={[styles.error, { color: colors.error }]}>
          {error}
        </AppText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    paddingVertical: 8,
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
  error: {
    marginTop: 4,
  },
});
