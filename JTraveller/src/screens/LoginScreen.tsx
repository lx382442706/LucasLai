import React, { useState } from 'react';
import { StyleSheet, View, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, TouchableOpacity, Keyboard, Alert, ImageBackground, Dimensions } from 'react-native';
import { StackActions } from '@react-navigation/native';
import CountryPicker, { CountryCode, Country } from 'react-native-country-picker-modal';
import { AppText } from '../components/atoms/AppText';
import { AppInput } from '../components/atoms/AppInput';
import { AppButton } from '../components/atoms/AppButton';
import { useAppTheme } from '../theme/ThemeProvider';
import { SPACING, ROUNDNESS } from '../constants/theme';
import { ServiceFactory } from '../services/ServiceFactory';
import { useUserStore } from '../stores/userStore';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const LoginScreen: React.FC<any> = ({ navigation }) => {
  const { colors } = useAppTheme();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [countryCode, setCountryCode] = useState<CountryCode>('CN');
  const [callingCode, setCallingCode] = useState('86');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const { login, isLoading } = useUserStore();

  // ... (useEffect remains same)

  const onSelectCountry = (country: Country) => {
    setCountryCode(country.cca2);
    setCallingCode(country.callingCode[0]);
    setShowCountryPicker(false);
  };

  const handleSendOTP = async () => {
    const fullPhone = `+${callingCode}${phone}`;
    if (!phone || phone.length < 8) {
      Alert.alert('提示', '请输入正确的手机号');
      return;
    }

    setIsSending(true);
    try {
      const authService = ServiceFactory.getAuthService();
      await authService.sendOTP(fullPhone);
      setCountdown(60);
      Alert.alert('提示', `验证码已发送至 +${callingCode} ${phone} (Mock模式下请使用 123456)`);
    } catch (err: any) {
      Alert.alert('发送失败', err.message || '请稍后再试');
    } finally {
      setIsSending(false);
    }
  };

  const handleLogin = async () => {
    const fullPhone = `+${callingCode}${phone}`;
    if (!phone || phone.length < 8) {
      Alert.alert('提示', '请输入正确的手机号');
      return;
    }
    if (!code || code.length !== 6) {
      Alert.alert('提示', '请输入6位验证码');
      return;
    }

    try {
      await login(fullPhone, code);
      const user = useUserStore.getState().user;
      if (user && (!user.nickname || user.nickname === '旅行者')) {
        navigation.navigate('Onboarding');
      } else {
        navigation.getParent()?.dispatch(StackActions.replace('Main'));
      }
    } catch (err: any) {
      Alert.alert('登录失败', err.message || '验证码错误');
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
        <ImageBackground
          source={require('../../assets/LoginBG.png')}
          style={styles.backgroundImage}
          resizeMode="cover"
        >
          {/* 顶部留空展示气球，底部 1/3 放置登录卡片 */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardView}
          >
            <View style={styles.topSpacer} />
            <View style={styles.loginCard}>
              <View style={styles.form}>
                <View style={styles.phoneInputContainer}>
                  <TouchableOpacity
                    onPress={() => setShowCountryPicker(true)}
                    style={[styles.countryPickerButton, { height: INPUT_HEIGHT, borderRadius: INPUT_RADIUS }]}
                  >
                    <CountryPicker
                      countryCode={countryCode}
                      withFilter
                      withFlag
                      withCallingCode
                      withEmoji
                      onSelect={onSelectCountry}
                      visible={showCountryPicker}
                      onClose={() => setShowCountryPicker(false)}
                      containerButtonStyle={{ marginRight: 0 }}
                    />
                    <AppText style={styles.callingCodeText}>+{callingCode}</AppText>
                    <AppInput.Icon icon="chevron-down" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>

                  <AppInput
                    placeholder="手机号"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    mode="outlined"
                    containerStyle={styles.phoneInput}
                    style={[styles.inputCommon, { backgroundColor: '#FFFFFF' }]}
                    outlineStyle={{ borderRadius: INPUT_RADIUS }}
                    outlineColor="rgba(0,0,0,0.12)"
                    activeOutlineColor={colors.primary}
                  />
                </View>

                <View style={styles.otpContainer}>
                  <AppInput
                    placeholder="6位验证码"
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    maxLength={6}
                    mode="outlined"
                    containerStyle={styles.otpInput}
                    style={[styles.inputCommon, { backgroundColor: '#FFFFFF' }]}
                    outlineStyle={{ borderRadius: INPUT_RADIUS }}
                    outlineColor="rgba(0,0,0,0.12)"
                    activeOutlineColor={colors.primary}
                    left={<AppInput.Icon icon="shield-check" />}
                  />
                  <AppButton
                    mode="contained"
                    onPress={handleSendOTP}
                    disabled={countdown > 0 || isSending}
                    style={styles.otpButton}
                    contentStyle={{ height: INPUT_HEIGHT }}
                  >
                    {countdown > 0 ? `${countdown}s` : '获取验证码'}
                  </AppButton>
                </View>

                <AppButton
                  mode="contained"
                  onPress={handleLogin}
                  loading={isLoading}
                  disabled={isLoading}
                  style={styles.loginButton}
                  contentStyle={{ height: INPUT_HEIGHT }}
                >
                  即刻出发
                </AppButton>
              </View>

              <View style={styles.footer}>
                <AppText variant="caption" color={colors.textHint} align="center">
                  登录即代表您同意《用户协议》和《隐私政策》
                </AppText>
              </View>
            </View>
          </KeyboardAvoidingView>
        </ImageBackground>
      </View>
    </TouchableWithoutFeedback>
  );
};

const INPUT_HEIGHT = 48;
const INPUT_RADIUS = 12;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  keyboardView: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
  topSpacer: {
    flex: 1,
    minHeight: SCREEN_HEIGHT * 0.55,
  },
  loginCard: {
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.xl,
  },
  form: {
    width: '100%',
  },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  countryPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: SPACING.sm,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  inputCommon: {
    height: INPUT_HEIGHT,
    borderRadius: INPUT_RADIUS,
  },
  callingCodeText: {
    fontSize: 16,
    marginHorizontal: 4,
    fontWeight: '500',
  },
  phoneInput: {
    flex: 1,
    marginBottom: 0,
  },
  otpContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  otpInput: {
    flex: 1,
    marginBottom: 0,
  },
  otpButton: {
    marginLeft: SPACING.sm,
    minWidth: 100,
    justifyContent: 'center',
    borderRadius: ROUNDNESS.pill,
  },
  loginButton: {
    marginTop: SPACING.md,
    borderRadius: ROUNDNESS.pill,
  },
  footer: {
    marginTop: SPACING.lg,
  },
});
