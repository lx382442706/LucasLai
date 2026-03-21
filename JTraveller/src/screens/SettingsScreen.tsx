import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppText } from '../components/atoms/AppText';
import { AppButton } from '../components/atoms/AppButton';
import { ProfileStackParamList } from '../navigation/ProfileStack';
import { SPACING, ROUNDNESS, SHADOWS, ACCENT_PRESETS } from '../constants/theme';
import { useAppTheme, type AppearanceMode } from '../theme/ThemeProvider';
import { useUserStore } from '../stores/userStore';
import type { UserPreferences } from '../types/user';
import type { AccentPresetId } from '../constants/theme';

type Props = {
  navigation: NativeStackNavigationProp<ProfileStackParamList, 'Settings'>;
};

const TRAVEL_STYLE_OPTIONS: { value: UserPreferences['travelStyle']; label: string }[] = [
  { value: 'budget', label: '经济实惠' },
  { value: 'quality', label: '舒适品质' },
  { value: 'luxury', label: '奢华享受' },
  { value: 'adventure', label: '户外探险' },
  { value: 'culture', label: '人文深度' },
];

const INTEREST_OPTIONS = ['美食', '文化', '自然', '购物', '亲子', '摄影', '徒步'] as const;

const APPEARANCE_OPTIONS: { value: AppearanceMode; label: string }[] = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
];

export const SettingsScreen: React.FC<Props> = () => {
  const { colors, isDark, appearance, setAppearance, accentPresetId, setAccentPresetId } = useAppTheme();
  const { user, isLoading, updatePreferences, updateProfile } = useUserStore();

  const [travelStyle, setTravelStyle] = useState<UserPreferences['travelStyle']>('quality');
  const [interests, setInterests] = useState<string[]>([]);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (!user) return;
    setTravelStyle(user.preferences.travelStyle);
    setInterests([...user.preferences.interests]);
  }, [user?.id, user?.updatedAt]);

  const onPickAvatar = useCallback(async () => {
    if (!user) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('需要相册权限', '请在系统设置中允许访问相册以更换头像。');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return;
    try {
      await updateProfile({ avatar: result.assets[0].uri });
    } catch {
      Alert.alert('更换失败', '请稍后重试。');
    }
  }, [user, updateProfile]);

  const onClearAvatar = useCallback(async () => {
    if (!user?.avatar) return;
    Alert.alert('清除头像', '确定恢复为默认字母头像？', [
      { text: '取消', style: 'cancel' },
      {
        text: '清除',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateProfile({ avatar: '' });
          } catch {
            Alert.alert('操作失败', '请稍后重试。');
          }
        },
      },
    ]);
  }, [user?.avatar, updateProfile]);

  const toggleInterest = (tag: string) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const onSavePreferences = async () => {
    if (!user) return;
    setSavingPrefs(true);
    try {
      await updatePreferences({ travelStyle, interests });
      Alert.alert('已保存', '旅行偏好已更新。');
    } catch {
      Alert.alert('保存失败', '请检查网络后重试。');
    } finally {
      setSavingPrefs(false);
    }
  };

  if (!user) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <AppText variant="body" color={colors.textSecondary}>
          请先登录
        </AppText>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <AppText variant="h3" style={styles.sectionTitle}>
        头像
      </AppText>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.avatarRow}>
          {user.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
              <AppText variant="h2" color="#FFFFFF">
                {user.nickname?.charAt(0) || '旅'}
              </AppText>
            </View>
          )}
          <View style={styles.avatarActions}>
            <AppButton mode="contained" onPress={onPickAvatar} disabled={isLoading}>
              从相册选择
            </AppButton>
            {!!user.avatar && (
              <AppButton mode="outlined" onPress={onClearAvatar} disabled={isLoading} style={styles.mtSm}>
                清除头像
              </AppButton>
            )}
          </View>
        </View>
      </View>

      <AppText variant="h3" style={styles.sectionTitle}>
        外观
      </AppText>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="caption" color={colors.textSecondary} style={styles.fieldLabel}>
          浅色 / 深色
        </AppText>
        <View style={styles.chipRow}>
          {APPEARANCE_OPTIONS.map((opt) => {
            const selected = appearance === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setAppearance(opt.value)}
                style={[
                  styles.chip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? `${colors.primary}18` : 'transparent',
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight="600"
                  color={selected ? colors.primary : colors.textPrimary}
                >
                  {opt.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <AppText variant="caption" color={colors.textSecondary} style={[styles.fieldLabel, styles.mtMd]}>
          强调色
        </AppText>
        <View style={styles.accentRow}>
          {ACCENT_PRESETS.map((p) => {
            const selected = accentPresetId === p.id;
            const dotColor = isDark ? p.primaryDark : p.primaryLight;
            return (
              <Pressable
                key={p.id}
                onPress={() => setAccentPresetId(p.id as AccentPresetId)}
                accessibilityLabel={p.label}
                style={[
                  styles.accentDotOuter,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <View style={[styles.accentDot, { backgroundColor: dotColor }]} />
              </Pressable>
            );
          })}
        </View>
        <AppText variant="caption" color={colors.textHint} style={styles.accentHint}>
          {ACCENT_PRESETS.find((p) => p.id === accentPresetId)?.label ?? ''}
        </AppText>
      </View>

      <AppText variant="h3" style={styles.sectionTitle}>
        旅行偏好
      </AppText>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="caption" color={colors.textSecondary} style={styles.fieldLabel}>
          旅行风格
        </AppText>
        <View style={styles.chipRowWrap}>
          {TRAVEL_STYLE_OPTIONS.map((opt) => {
            const selected = travelStyle === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setTravelStyle(opt.value)}
                style={[
                  styles.chip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? `${colors.primary}18` : 'transparent',
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight="600"
                  color={selected ? colors.primary : colors.textPrimary}
                >
                  {opt.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <AppText variant="caption" color={colors.textSecondary} style={[styles.fieldLabel, styles.mtMd]}>
          兴趣标签（多选）
        </AppText>
        <View style={styles.chipRowWrap}>
          {INTEREST_OPTIONS.map((tag) => {
            const selected = interests.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleInterest(tag)}
                style={[
                  styles.chip,
                  {
                    borderColor: selected ? colors.primary : colors.border,
                    backgroundColor: selected ? `${colors.primary}18` : 'transparent',
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight="600"
                  color={selected ? colors.primary : colors.textPrimary}
                >
                  {tag}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <AppButton
          mode="contained"
          onPress={onSavePreferences}
          disabled={savingPrefs || isLoading}
          style={styles.saveBtn}
        >
          {savingPrefs ? '保存中…' : '保存旅行偏好'}
        </AppButton>
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.lg, paddingBottom: SPACING.huge },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { marginBottom: SPACING.md, marginLeft: SPACING.xs },
  card: {
    padding: SPACING.xl,
    borderRadius: ROUNDNESS.cardLarge,
    borderWidth: 1,
    marginBottom: SPACING.xxl,
    ...SHADOWS.card,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarActions: { flex: 1, marginLeft: SPACING.lg },
  mtSm: { marginTop: SPACING.sm },
  fieldLabel: { marginBottom: SPACING.sm },
  mtMd: { marginTop: SPACING.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chipRowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: ROUNDNESS.tag,
    borderWidth: 1,
  },
  accentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    alignItems: 'center',
  },
  accentDotOuter: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accentDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  accentHint: { marginTop: SPACING.sm },
  saveBtn: { marginTop: SPACING.lg },
  bottomSpacer: { height: SPACING.xl },
});
