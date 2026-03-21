import React, { useMemo, useState } from 'react';
import { StyleSheet, View, ScrollView, Alert, Image, Pressable, useWindowDimensions } from 'react-native';
import { StackActions } from '@react-navigation/native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import * as ImagePicker from 'expo-image-picker';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { AppText } from '../components/atoms/AppText';
import { AppInput } from '../components/atoms/AppInput';
import { AppButton } from '../components/atoms/AppButton';
import { AppTag } from '../components/atoms/AppTag';
import { useAppTheme } from '../theme/ThemeProvider';
import { SPACING, ROUNDNESS } from '../constants/theme';
import { useUserStore } from '../stores/userStore';
import { UserPreferences } from '../types/user';

const INTEREST_CATEGORIES = [
  {
    name: '户外自然',
    options: ['自然风光', '徒步登山', '潜水冲浪', '滑雪冰雪', '露营野炊', '国家公园'],
  },
  {
    name: '人文艺术',
    options: ['历史古迹', '博物馆', '美术馆', '当地生活', '宗教文化', '建筑设计'],
  },
  {
    name: '美食购物',
    options: ['地道小吃', '精致餐厅', '咖啡甜点', '特色集市', '免税购物', '奢侈品牌'],
  },
  {
    name: '休闲娱乐',
    options: ['主题乐园', '温泉SPA', '夜生活', '音乐节', '亲子研学', '旅拍摄影'],
  },
];

const TRAVEL_STYLE_OPTIONS: { label: string; value: UserPreferences['travelStyle'] }[] = [
  { label: '特种兵', value: 'budget' },
  { label: '休闲度假', value: 'quality' },
  { label: '徒步户外', value: 'luxury' },
  { label: '美食探索', value: 'adventure' },
  { label: '城市文化', value: 'culture' },
];

const INTEREST_TAG_COLUMNS = 3;

export const OnboardingScreen: React.FC<any> = ({ navigation }) => {
  const { colors } = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();

  /** 兴趣页：固定列宽，保证每个「标签格」同宽对齐 */
  const interestTagCellWidth = useMemo(() => {
    const horizontalPad = SPACING.xxl * 2;
    const gap = SPACING.md;
    const inner = windowWidth - horizontalPad;
    const totalGaps = gap * (INTEREST_TAG_COLUMNS - 1);
    return Math.max(88, Math.floor((inner - totalGaps) / INTEREST_TAG_COLUMNS));
  }, [windowWidth]);
  const [step, setStep] = useState(1);
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [birthday, setBirthday] = useState<Date>(new Date(2000, 0, 1));
  const [gender, setGender] = useState<'male' | 'female' | 'other' | null>(null);
  const [travelStyle, setTravelStyle] = useState<UserPreferences['travelStyle']>('quality');
  const [interests, setInterests] = useState<string[]>([]);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const { updatePreferences, isLoading } = useUserStore();

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('抱歉', '我们需要相册权限来更换头像');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setAvatar(result.assets[0].uri);
      }
    } catch (err: any) {
      Alert.alert('选择失败', err?.message || '无法打开相册，请稍后再试');
    }
  };

  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = (date: Date) => {
    setBirthday(date);
    hideDatePicker();
  };

  const handleNext = () => {
    if (step === 1 && !nickname.trim()) {
      Alert.alert('提示', '请输入您的昵称');
      return;
    }
    if (step < 3) {
      setStep(step + 1);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const toggleInterest = (interest: string) => {
    setInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest]
    );
  };

  const handleFinish = async () => {
    try {
      await updatePreferences({
        travelStyle,
        interests,
      });
      
      useUserStore.getState().setUser({
        ...useUserStore.getState().user!,
        nickname: nickname.trim(),
        avatar: avatar || '',
      });

      Alert.alert('欢迎', `太棒了，${nickname}！开启您的 AI 旅行之旅吧。`, [
        {
          text: '进入首页',
          onPress: () =>
            navigation.getParent()?.dispatch(StackActions.replace('Main')),
        },
      ]);
    } catch (err: any) {
      Alert.alert('保存失败', err.message || '请稍后再试');
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <AppText variant="h2" style={styles.stepTitle}>基本信息</AppText>
      <AppText variant="body" color={colors.textSecondary} style={styles.stepDesc}>
        完善您的基础资料，让我们更了解您
      </AppText>
      
      <View style={styles.avatarSection}>
        <TouchableOpacity
          onPress={pickImage}
          activeOpacity={0.7}
          style={styles.avatarPicker}
          accessible
          accessibilityLabel="更换头像"
          accessibilityRole="button"
        >
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatarImage} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '15', borderColor: colors.primary }]}>
              <AppInput.Icon icon="camera" color={colors.primary} size={32} />
            </View>
          )}
        </TouchableOpacity>
        <AppText variant="caption" color={colors.primary} style={styles.avatarHint}>
          点击更换头像
        </AppText>
      </View>

      <AppInput
        label="昵称"
        placeholder="例如：环球旅行家"
        value={nickname}
        onChangeText={setNickname}
        containerStyle={styles.inputRow}
        style={styles.largeInput}
      />

      <Pressable onPress={showDatePicker}>
        <View pointerEvents="none">
          <AppInput
            label="生日"
            value={birthday.toLocaleDateString()}
            editable={false}
            right={<AppInput.Icon icon="calendar" />}
            containerStyle={styles.inputRow}
            style={styles.largeInput}
          />
        </View>
      </Pressable>

      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        date={birthday}
        maximumDate={new Date()}
        onConfirm={handleConfirm}
        onCancel={hideDatePicker}
        confirmTextIOS="确认"
        cancelTextIOS="取消"
      />

      <View style={styles.genderContainer}>
        <AppText variant="body" style={styles.genderLabel}>性别</AppText>
        <View style={styles.genderOptions}>
          {(['male', 'female', 'other'] as const).map((g) => (
            <AppTag
              key={g}
              label={g === 'male' ? '男' : g === 'female' ? '女' : '其他'}
              selected={gender === g}
              onToggle={() => setGender(g)}
              style={styles.genderTag}
            />
          ))}
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <AppText variant="h2" style={styles.stepTitle}>您的旅行风格是？</AppText>
      <AppText variant="body" color={colors.textSecondary} style={styles.stepDesc}>
        我们会根据您的风格推荐合适的行程和酒店
      </AppText>
      <View style={styles.styleOptions}>
        {TRAVEL_STYLE_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.label}
            onPress={() => setTravelStyle(option.value)}
            style={[
              styles.styleCard,
              {
                backgroundColor: colors.surface,
                borderColor: travelStyle === option.value ? colors.primary : colors.border,
                borderWidth: travelStyle === option.value ? 2 : 1,
              },
            ]}
          >
            <AppText
              variant="h3"
              color={travelStyle === option.value ? colors.primary : colors.textPrimary}
            >
              {option.label}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <AppText variant="h2" style={styles.stepTitle}>您对什么感兴趣？</AppText>
      <AppText variant="body" color={colors.textSecondary} style={styles.stepDesc}>
        选择您感兴趣的标签，我们将为您精准推荐
      </AppText>
      {INTEREST_CATEGORIES.map((category) => (
        <View key={category.name} style={styles.categoryContainer}>
          <AppText variant="h3" style={styles.categoryName}>{category.name}</AppText>
          <View style={styles.tagGrid}>
            {category.options.map((interest) => (
              <View
                key={interest}
                style={[styles.tagCell, { width: interestTagCellWidth }]}
              >
                <AppTag
                  label={interest}
                  selected={interests.includes(interest)}
                  onToggle={() => toggleInterest(interest)}
                  style={styles.interestTagUniform}
                />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.progressContainer}>
        {[1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.progressBar,
              {
                backgroundColor: i <= step ? colors.primary : colors.border,
                flex: 1,
                marginHorizontal: 2,
              },
            ]}
          />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </ScrollView>

      <View style={styles.footer}>
        {step > 1 && (
          <AppButton
            mode="outlined"
            onPress={handleBack}
            style={styles.backButton}
          >
            上一步
          </AppButton>
        )}
        <AppButton
          mode="contained"
          onPress={handleNext}
          loading={isLoading}
          disabled={isLoading}
          style={styles.nextButton}
        >
          {step === 3 ? '完成设置' : '下一步'}
        </AppButton>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.huge,
    paddingBottom: SPACING.md,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xl,
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    marginBottom: SPACING.xs,
  },
  stepDesc: {
    marginBottom: SPACING.xxxl,
    lineHeight: 24,
  },
  styleOptions: {
    gap: SPACING.md,
  },
  styleCard: {
    width: '100%',
    minHeight: 56,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xxl,
    borderRadius: ROUNDNESS.cardLarge,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  tagGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  tagCell: {
    // width 由 interestTagCellWidth 动态设置，与 gap 共同保证每行三列对齐
  },
  interestTagUniform: {
    width: '100%',
    marginRight: 0,
    marginBottom: 0,
    minHeight: 48,
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.sm,
    borderRadius: ROUNDNESS.cardSmall,
    alignSelf: 'stretch',
  },
  tag: {
    marginRight: SPACING.md,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  categoryContainer: {
    marginBottom: SPACING.xl,
  },
  categoryName: {
    marginBottom: SPACING.md,
    fontSize: 18,
    fontWeight: '700',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatarPicker: {
    marginBottom: SPACING.sm,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  avatarHint: {
    fontWeight: '600',
  },
  inputRow: {
    width: '100%',
    marginBottom: SPACING.lg,
  },
  largeInput: {
    minHeight: 56,
    height: 56,
  },
  genderContainer: {
    marginTop: SPACING.md,
  },
  genderLabel: {
    marginBottom: SPACING.sm,
    color: '#666',
  },
  genderOptions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  genderTag: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
  },
  footer: {
    flexDirection: 'row',
    padding: SPACING.xxl,
    gap: SPACING.md,
  },
  backButton: {
    flex: 1,
  },
  nextButton: {
    flex: 2,
  },
});
