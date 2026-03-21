import React from 'react';
import { View, Pressable } from 'react-native';
import { AppText } from '../atoms/AppText';
import { AppIcon } from '../atoms/AppIcon';
import { useAppTheme } from '../../theme/ThemeProvider';

interface MenuItemProps {
  icon: string;
  label: string;
  subtitle?: string;
  onPress: () => void;
}

export const MenuItem: React.FC<MenuItemProps> = ({ icon, label, subtitle, onPress }) => {
  const { colors } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center p-7 rounded-card mb-6 bg-surface border border-border shadow-sm active:opacity-90 overflow-hidden"
    >
      <View className="w-12 h-12 rounded-card-sm justify-center items-center mr-6 bg-primary/10">
        <AppIcon name={icon} size={22} color={colors.primary} />
      </View>
      <View className="flex-1">
        <AppText variant="h3" className="mb-0.5">
          {label}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textHint} className="leading-[18px]">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <AppIcon name="chevron-right" size={18} color={colors.textHint} />
    </Pressable>
  );
};
