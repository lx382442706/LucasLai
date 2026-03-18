import React from 'react';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAppTheme } from '../../theme/ThemeProvider';

interface AppIconProps {
  name: string;
  size?: number;
  color?: string;
}

export const AppIcon: React.FC<AppIconProps> = ({ name, size = 24, color }) => {
  const { colors } = useAppTheme();
  return (
    <MaterialCommunityIcons
      name={name}
      size={size}
      color={color || colors.textPrimary}
    />
  );
};
