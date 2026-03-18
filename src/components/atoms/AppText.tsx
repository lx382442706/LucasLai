import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

interface AppTextProps extends TextProps {
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'bodyBold' | 'caption' | 'label';
  color?: string;
}

export const AppText: React.FC<AppTextProps> = ({ 
  variant = 'body', 
  color, 
  style, 
  children, 
  ...props 
}) => {
  const { theme, colors } = useTheme();
  
  const textStyle = {
    ...theme.typography[variant],
    color: color || colors.text,
  };

  return (
    <Text style={[textStyle, style]} {...props}>
      {children}
    </Text>
  );
};
