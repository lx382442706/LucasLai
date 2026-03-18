import React, { useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { useAppTheme } from '../theme/ThemeProvider';
import { useUserStore } from '../stores/userStore';
import { AppText } from '../components/atoms/AppText';
import { SPACING } from '../constants/theme';

export const SplashScreen: React.FC<any> = ({ navigation }) => {
  const { colors } = useAppTheme();
  const { checkSession, isAuthenticated, user } = useUserStore();

  useEffect(() => {
    const init = async () => {
      // 模拟启动延时，展示 Logo
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      await checkSession();
      
      const state = useUserStore.getState();
      if (state.isAuthenticated) {
        // 已登录，检查是否完成 Onboarding
        if (!state.user?.nickname || state.user?.nickname === '旅行者') {
          navigation.replace('Auth', { screen: 'Onboarding' });
        } else {
          navigation.replace('Main');
        }
      } else {
        // 未登录，去 Auth 栈（Login）
        navigation.replace('Auth');
      }
    };

    init();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      <View style={styles.logoContainer}>
        <AppText variant="h1" color="#FFFFFF" style={styles.logoText}>
          J-Traveller
        </AppText>
        <AppText variant="body" color="#FFFFFF" style={styles.tagline}>
          您的 AI 旅行助手
        </AppText>
      </View>
      <ActivityIndicator color="#FFFFFF" size="large" style={styles.loader} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: SPACING.huge,
  },
  logoText: {
    fontSize: 40,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  tagline: {
    marginTop: SPACING.sm,
    opacity: 0.8,
  },
  loader: {
    position: 'absolute',
    bottom: 100,
  },
});
