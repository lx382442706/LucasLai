import React from 'react';
import { Text, TextProps, TextStyle } from 'react-native';
import { TYPOGRAPHY } from '../../constants/theme';
import { useAppTheme } from '../../theme/ThemeProvider';

interface AppTextProps extends TextProps {
  variant?: keyof typeof TYPOGRAPHY;
  color?: string;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  weight?: TextStyle['fontWeight'];
}

export const AppText: React.FC<AppTextProps> = ({
  variant = 'body',
  color,
  align,
  weight,
  style,
  children,
  ...props
}) => {
  const { colors } = useAppTheme();
  
  const textStyle: TextStyle = {
    ...TYPOGRAPHY[variant],
    color: color || colors.textPrimary,
    textAlign: align,
    fontWeight: weight || (TYPOGRAPHY[variant] as any).fontWeight,
  };

  return (
    <Text style={[textStyle, style]} {...props}>
      {children}
    </Text>
  );
};
