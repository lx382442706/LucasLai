import React from 'react';
import { StyleSheet, View, ScrollView, Image, TouchableOpacity, Alert } from 'react-native';
import { StackActions } from '@react-navigation/native';
import { AppText } from '../components/atoms/AppText';
import { AppButton } from '../components/atoms/AppButton';
import { AppTag } from '../components/atoms/AppTag';
import { useAppTheme } from '../theme/ThemeProvider';
import { SPACING, ROUNDNESS } from '../constants/theme';
import { useUserStore } from '../stores/userStore';

export const ProfileScreen: React.FC<any> = ({ navigation }) => {
  const { colors } = useAppTheme();
  const { user, logout } = useUserStore();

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

  if (!user) return null;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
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
        <AppButton
          mode="outlined"
          onPress={() => navigation.navigate('Settings')}
          style={styles.settingsButton}
        >
          设置
        </AppButton>
      </View>

      <View style={styles.section}>
        <AppText variant="h3" style={styles.sectionTitle}>旅行偏好</AppText>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.infoRow}>
            <AppText variant="body" color={colors.textSecondary}>旅行风格</AppText>
            <AppText variant="body" weight="600">
              {user.preferences.travelStyle === 'budget' ? '经济实惠' : 
               user.preferences.travelStyle === 'quality' ? '舒适品质' : '奢华享受'}
            </AppText>
          </View>
          <View style={styles.divider} />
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
    borderBottomLeftRadius: ROUNDNESS.bottomSheet,
    borderBottomRightRadius: ROUNDNESS.bottomSheet,
    marginBottom: SPACING.lg,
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
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    marginBottom: SPACING.md,
    marginLeft: SPACING.xs,
  },
  card: {
    padding: SPACING.lg,
    borderRadius: ROUNDNESS.cardLarge,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  divider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: SPACING.xs,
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
  settingsButton: {
    marginBottom: SPACING.lg,
  },
});
