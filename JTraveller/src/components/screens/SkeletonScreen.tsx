import React from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { AppText } from '../atoms/AppText';
import { MenuItem } from '../molecules/MenuItem';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../constants/theme';

interface SkeletonScreenProps {
  title: string;
  navigation?: { navigate: (screen: string, params?: object) => void };
  /** 测试入口：带图标的菜单项 */
  testButtons?: Array<{
    label: string;
    screen: string;
    params?: object;
    icon?: string;
    subtitle?: string;
  }>;
}

const DEFAULT_ICONS: Record<string, string> = {
  ImportInspiration: 'link-plus',
  MyInspirations: 'heart-outline',
  CityFilter: 'map-marker-radius',
  CardSwipe: 'cards-outline',
  SwipeResult: 'format-list-bulleted',
  TripDetail: 'map-marker-path',
  TripGenerateParams: 'magic-staff',
  TripGenerating: 'progress-clock',
  FlightSearch: 'airplane',
  Currency: 'currency-usd',
  Visa: 'passport',
  Settings: 'cog-outline',
  POIDetail: 'map-marker',
  POISearch: 'magnify',
};

export const SkeletonScreen: React.FC<SkeletonScreenProps> = ({ title, navigation, testButtons = [] }) => {
  const { colors } = useAppTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.placeholder}>
          页面开发中，敬请期待
        </AppText>
      </View>
      {testButtons.length > 0 && navigation ? (
        <View style={styles.menu}>
          {testButtons.map((btn) => (
            <MenuItem
              key={btn.screen}
              icon={btn.icon ?? DEFAULT_ICONS[btn.screen] ?? 'chevron-right'}
              label={btn.label}
              subtitle={btn.subtitle}
              onPress={() => navigation.navigate(btn.screen, btn.params)}
            />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xxxl,
  },
  header: { marginBottom: SPACING.xl },
  title: { marginBottom: SPACING.xs },
  placeholder: { lineHeight: 22 },
  menu: { marginTop: SPACING.sm },
});
