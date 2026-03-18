import React from 'react';
import { TextInput, TextInputProps } from 'react-native-paper';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { useAppTheme } from '../../theme/ThemeProvider';
import { ROUNDNESS, SPACING } from '../../constants/theme';

interface AppInputProps extends Omit<TextInputProps, 'theme'> {
  containerStyle?: ViewStyle;
  errorText?: string;
}

interface AppInputComponent extends React.FC<AppInputProps> {
  Icon: typeof TextInput.Icon;
}

export const AppInput: AppInputComponent = ({
  label,
  errorText,
  containerStyle,
  style,
  ...props
}) => {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, containerStyle]}>
      <TextInput
        label={label}
        mode="outlined"
        error={!!errorText}
        outlineStyle={{ borderRadius: ROUNDNESS.input }}
        style={[styles.input, { backgroundColor: colors.surface }, style]}
        {...props}
      />
      {!!errorText && (
        <AppText variant="caption" color={colors.error} style={styles.error}>
          {errorText}
        </AppText>
      )}
    </View>
  );
};

AppInput.Icon = TextInput.Icon;

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  input: {
    fontSize: 15,
  },
  error: {
    marginTop: SPACING.xs,
    marginLeft: SPACING.xs,
  },
});
