import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { AppText } from '../../components/atoms/AppText';
import { AppIcon } from '../../components/atoms/AppIcon';
import { MenuItem } from '../../components/molecules/MenuItem';
import { useAppTheme } from '../../theme/ThemeProvider';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreStackParamList } from '../../navigation/ExploreStack';

type Props = {
  navigation: NativeStackNavigationProp<ExploreStackParamList, 'InspirationHome'>;
};

/** 获取 MainStack 的 navigation，用于跳转 TripGenerateParams 等 */
const getMainStackNav = (nav: Props['navigation']) => nav.getParent()?.getParent();

export const InspirationHomeScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useAppTheme();
  const mainStackNav = getMainStackNav(navigation);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-7 pt-9 pb-16"
      showsVerticalScrollIndicator={false}
    >
      {/* 顶部：搜索 + 定位 */}
      <View className="flex-row items-center gap-2 mb-9">
        <Pressable className="flex-1 flex-row items-center py-6 px-7 rounded-full bg-surface border border-border shadow-sm active:opacity-90">
          <AppIcon name="magnify" size={18} color={colors.textHint} />
          <AppText variant="body" color={colors.textHint} className="flex-1 ml-2">
            搜索目的地、景点、美食
          </AppText>
        </Pressable>
        <Pressable className="flex-row items-center py-6 px-7 rounded-full bg-surface border border-border shadow-sm active:opacity-90">
          <AppIcon name="map-marker-outline" size={18} color={colors.primary} />
          <AppText variant="caption" color={colors.primary} className="ml-1 font-semibold">
            定位
          </AppText>
        </Pressable>
      </View>

      {/* 标题区：大量留白 */}
      <View className="mb-9">
        <AppText variant="h1" className="mb-2">
          发现灵感
        </AppText>
        <AppText variant="body" color={colors.textSecondary} className="leading-relaxed">
          从收藏到行程，一步步规划你的专属旅程
        </AppText>
      </View>

      <View>
        <MenuItem
          icon="link-plus"
          label="导入灵感"
          subtitle="从小红书、Instagram 导入"
          onPress={() => navigation.navigate('ImportInspiration')}
        />
        <MenuItem
          icon="heart-outline"
          label="我的灵感"
          subtitle="查看已收藏的灵感"
          onPress={() => navigation.navigate('MyInspirations')}
        />
        <MenuItem
          icon="map-marker-radius"
          label="城市筛选"
          subtitle="选择目的地城市"
          onPress={() => navigation.navigate('CityFilter')}
        />
        <MenuItem
          icon="cards-outline"
          label="卡片滑动"
          subtitle="必去 / 候选 / 排除"
          onPress={() => navigation.navigate('CardSwipe')}
        />
        <MenuItem
          icon="magic-staff"
          label="生成行程"
          subtitle="根据偏好生成行程"
          onPress={() => mainStackNav?.navigate('TripGenerateParams')}
        />
      </View>
    </ScrollView>
  );
};
