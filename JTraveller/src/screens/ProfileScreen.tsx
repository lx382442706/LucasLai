import React from 'react';
import { StyleSheet, View, ScrollView, Image, TouchableOpacity, Alert } from 'react-native';
import { StackActions } from '@react-navigation/native';
import { AppText } from '../components/atoms/AppText';
import { AppButton } from '../components/atoms/AppButton';
import { AppTag } from '../components/atoms/AppTag';
import { MenuItem } from '../components/molecules/MenuItem';
import { useAppTheme } from '../theme/ThemeProvider';
import { SPACING, ROUNDNESS, SHADOWS } from '../constants/theme';
import { useUserStore } from '../stores/userStore';
import type { UserPreferences } from '../types/user';

const TRAVEL_STYLE_LABELS: Record<UserPreferences['travelStyle'], string> = {
  budget: '经济实惠',
  quality: '舒适品质',
  luxury: '奢华享受',
  adventure: '户外探险',
  culture: '人文深度',
};

export const ProfileScreen: React.FC<any> = ({ navigation }) => {
  const { colors } = useAppTheme();
  const { user, logout } = useUserStore();

  if (!user) return null;

  const handleLogout = () => {
    Alert.alert('退出登录', '确定要退出当前账号吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定',
        style: 'destructive',
        onPress: async () => {
          await logout(user.phone);
          const rootNav = navigation.getParent()?.getParent()?.getParent();
          rootNav?.dispatch(StackActions.replace('Auth'));
        },
      },
    ]);
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.avatarContainer}>
          {user.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
              <AppText variant="h1" color="#FFFFFF">
                {user.nickname?.charAt(0) || '旅'}
              </AppText>
            </View>
          )}
        </View>
        <AppText variant="h2" style={styles.nickname}>{user.nickname}</AppText>
        <AppText variant="body" color={colors.textSecondary}>{user.phone}</AppText>
      </View>

      <View style={styles.section}>
        <MenuItem
          icon="cog-outline"
          label="设置"
          subtitle="主题、头像与旅行偏好"
          onPress={() => navigation.navigate('Settings')}
        />
      </View>

      <View style={styles.section}>
        <AppText variant="h3" style={styles.sectionTitle}>旅行偏好</AppText>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.infoRow}>
            <AppText variant="body" color={colors.textSecondary}>旅行风格</AppText>
            <AppText variant="body" weight="600">
              {TRAVEL_STYLE_LABELS[user.preferences.travelStyle]}
            </AppText>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.infoRow}>
            <AppText variant="body" color={colors.textSecondary}>兴趣标签</AppText>
            <View style={styles.tagContainer}>
              {user.preferences.interests.map((interest) => (
                <AppTag key={interest} label={interest} style={styles.tag} />
              ))}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <AppButton
          variant="danger"
          onPress={handleLogout}
          style={styles.logoutButton}
        >
          退出登录
        </AppButton>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingVertical: SPACING.huge,
    paddingHorizontal: SPACING.xl,
    borderBottomLeftRadius: ROUNDNESS.bottomSheet,
    borderBottomRightRadius: ROUNDNESS.bottomSheet,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderTopWidth: 0,
    ...SHADOWS.card,
  },
  avatarContainer: {
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nickname: {
    marginBottom: SPACING.xs,
  },
  section: {
    paddingHorizontal: SPACING.xl,
    marginBottom: SPACING.xxl,
  },
  sectionTitle: {
    marginBottom: SPACING.md,
    marginLeft: SPACING.xs,
  },
  card: {
    padding: SPACING.xl,
    borderRadius: ROUNDNESS.cardLarge,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  divider: {
    height: 1,
    marginVertical: SPACING.sm,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    maxWidth: '60%',
  },
  tag: {
    marginLeft: SPACING.xs,
    marginBottom: 0,
  },
  logoutButton: {
    marginTop: SPACING.xl,
  },
});
