import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../atoms/AppText';
import { AppButton } from '../atoms/AppButton';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../constants/theme';

interface SkeletonScreenProps {
  title: string;
  navigation?: { navigate: (screen: string, params?: object) => void };
  /** 测试按钮：点击后执行的导航 */
  testButtons?: Array<{
    label: string;
    screen: string;
    params?: object;
  }>;
}

export const SkeletonScreen: React.FC<SkeletonScreenProps> = ({ title, navigation, testButtons = [] }) => {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <AppText variant="h2" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.placeholder}>
          页面骨架占位内容
        </AppText>
        {testButtons.length > 0 && navigation ? (
          <View style={styles.buttons}>
            {testButtons.map((btn) => (
              <AppButton
                key={btn.screen}
                mode="outlined"
                onPress={() => navigation.navigate(btn.screen, btn.params)}
                style={styles.button}
              >
                {btn.label}
              </AppButton>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: SPACING.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    marginBottom: SPACING.md,
  },
  placeholder: {
    marginBottom: SPACING.xl,
  },
  buttons: {
    gap: SPACING.md,
  },
  button: {
    marginBottom: SPACING.sm,
  },
});
