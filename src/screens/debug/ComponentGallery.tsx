import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText } from '../../components/atoms/AppText';
import { AppButton } from '../../components/atoms/AppButton';
import { AppCard } from '../../components/atoms/AppCard';
import { AppInput } from '../../components/atoms/AppInput';
import { Toast, ToastHandle } from '../../components/Toast';
import { LoadingOverlay } from '../../components/LoadingOverlay';
import { AppBottomSheet } from '../../components/AppBottomSheet';
import BottomSheet from '@gorhom/bottom-sheet';

export const ComponentGallery: React.FC = () => {
  const { colors, theme, isDark } = useTheme();
  const toastRef = React.useRef<ToastHandle>(null);
  const [loading, setLoading] = React.useState(false);
  const bottomSheetRef = React.useRef<BottomSheet>(null);

  const showToast = (type: any) => {
    toastRef.current?.show(`这是一个 ${type} 提示`, type);
  };

  const triggerLoading = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 2000);
  };

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <AppText variant="h1" style={styles.title}>组件库展示 (Gallery)</AppText>
      <AppText variant="body" style={styles.subtitle}>当前模式: {isDark ? '深色' : '浅色'}</AppText>

      {/* Typography */}
      <AppCard style={styles.section}>
        <AppText variant="h2">Typography</AppText>
        <AppText variant="h1">Heading 1</AppText>
        <AppText variant="h2">Heading 2</AppText>
        <AppText variant="h3">Heading 3</AppText>
        <AppText variant="body">Body Text</AppText>
        <AppText variant="bodyBold">Body Bold Text</AppText>
        <AppText variant="caption">Caption Text</AppText>
        <AppText variant="label">Label Text</AppText>
      </AppCard>

      {/* Buttons */}
      <AppCard style={styles.section}>
        <AppText variant="h2">Buttons</AppText>
        <View style={styles.row}>
          <AppButton title="Primary" variant="primary" style={styles.button} />
          <AppButton title="Secondary" variant="secondary" style={styles.button} />
        </View>
        <View style={styles.row}>
          <AppButton title="Outline" variant="outline" style={styles.button} />
          <AppButton title="Ghost" variant="ghost" style={styles.button} />
        </View>
        <View style={styles.row}>
          <AppButton title="Small" size="sm" style={styles.button} />
          <AppButton title="Large" size="lg" style={styles.button} />
        </View>
        <AppButton title="Loading" loading style={styles.fullButton} />
        <AppButton title="Disabled" disabled style={styles.fullButton} />
      </AppCard>

      {/* Inputs */}
      <AppCard style={styles.section}>
        <AppText variant="h2">Inputs</AppText>
        <AppInput label="用户名" placeholder="请输入用户名" />
        <AppInput label="密码" placeholder="请输入密码" secureTextEntry />
        <AppInput label="错误状态" placeholder="有错误的输入框" error="这是一个错误提示" />
      </AppCard>

      {/* Feedback & Overlays */}
      <AppCard style={styles.section}>
        <AppText variant="h2">Feedback & Overlays</AppText>
        <View style={styles.row}>
          <AppButton title="Success Toast" variant="outline" onPress={() => showToast('success')} style={styles.button} />
          <AppButton title="Error Toast" variant="outline" onPress={() => showToast('error')} style={styles.button} />
        </View>
        <AppButton title="显示全屏加载" variant="secondary" onPress={triggerLoading} style={styles.fullButton} />
        <AppButton title="打开底部弹窗" variant="primary" onPress={() => bottomSheetRef.current?.expand()} style={styles.fullButton} />
      </AppCard>

      <Toast ref={toastRef} />
      <LoadingOverlay visible={loading} message="正在加载中..." />
      <AppBottomSheet ref={bottomSheetRef}>
        <AppText variant="h2">底部弹窗内容</AppText>
        <AppText variant="body">这里可以放置任何组件，比如列表、表单等。</AppText>
        <AppButton title="关闭" onPress={() => bottomSheetRef.current?.close()} style={{ marginTop: 20 }} />
      </AppBottomSheet>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  title: {
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    marginBottom: 24,
    textAlign: 'center',
    opacity: 0.7,
  },
  section: {
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  button: {
    flex: 0.48,
  },
  fullButton: {
    marginBottom: 12,
  },
});
