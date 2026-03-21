import React from 'react';
import { Button, ButtonProps as PaperButtonProps } from 'react-native-paper';
import { StyleSheet } from 'react-native';
import { ROUNDNESS } from '../../constants/theme';

interface AppButtonProps extends Omit<PaperButtonProps, 'children'> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  children: React.ReactNode;
}

export const AppButton: React.FC<AppButtonProps> = ({
  variant = 'primary',
  mode,
  children,
  style,
  labelStyle,
  ...props
}) => {
  let finalMode: PaperButtonProps['mode'] = mode || 'contained';

  if (variant === 'ghost') {
    finalMode = 'text';
  } else if (variant === 'danger') {
    finalMode = 'contained';
  }

  return (
    <Button
      mode={finalMode}
      style={[styles.button, variant === 'danger' && styles.dangerButton, style]}
      labelStyle={[styles.label, labelStyle]}
      {...props}
    >
      {children}
    </Button>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: ROUNDNESS.pill,
  },
  dangerButton: {
    backgroundColor: '#B85C5C', // 低饱和危险色
  },
  label: {
    paddingVertical: 6,
  },
});
