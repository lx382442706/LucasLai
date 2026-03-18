import React, { useRef, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { AppText } from '../../components/atoms/AppText';
import { AppButton } from '../../components/atoms/AppButton';
import { AppCard } from '../../components/atoms/AppCard';
import { AppInput } from '../../components/atoms/AppInput';
import { AppDivider } from '../../components/atoms/AppDivider';
import { AppIcon } from '../../components/atoms/AppIcon';
import { useToast } from '../../components/global/Toast';
import { LoadingOverlay } from '../../components/global/LoadingOverlay';
import { AppBottomSheet } from '../../components/global/AppBottomSheet';
import { AppBadge } from '../../components/atoms/AppBadge';
import { AppTag } from '../../components/atoms/AppTag';
import { AppSkeleton } from '../../components/atoms/AppSkeleton';
import { ConfirmDialog } from '../../components/global/ConfirmDialog';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../constants/theme';
import BottomSheet from '@gorhom/bottom-sheet';

export const ComponentGallery: React.FC = () => {
  const { toggleTheme, isDark, colors } = useAppTheme();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const bottomSheetRef = useRef<BottomSheet>(null);

  const triggerLoading = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 2000);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <AppText variant="h1" align="center" style={styles.title}>
          Component Gallery
        </AppText>

        {/* 主题切换 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Theme Management</AppText>
          <AppDivider />
          <AppText>Current Mode: {isDark ? 'Dark' : 'Light'}</AppText>
          <AppButton onPress={toggleTheme} style={styles.button}>
            Toggle Theme
          </AppButton>
        </AppCard>

        {/* 文本样式 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Typography</AppText>
          <AppDivider />
          <AppText variant="h1">H1 Title</AppText>
          <AppText variant="h2">H2 Title</AppText>
          <AppText variant="h3">H3 Title</AppText>
          <AppText variant="body">Body Text - 默认正文样式</AppText>
          <AppText variant="caption">Caption - 辅助说明文字</AppText>
          <AppText variant="label">Label - 标签文字</AppText>
        </AppCard>

        {/* 按钮 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Buttons</AppText>
          <AppDivider />
          <AppButton mode="contained" style={styles.button}>
            Primary Button
          </AppButton>
          <AppButton mode="outlined" style={styles.button}>
            Outlined Button
          </AppButton>
          <AppButton variant="ghost" style={styles.button}>
            Ghost Button
          </AppButton>
          <AppButton variant="danger" style={styles.button}>
            Danger Button
          </AppButton>
          <AppButton loading style={styles.button}>
            Loading Button
          </AppButton>
        </AppCard>

        {/* 输入框 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Inputs</AppText>
          <AppDivider />
          <AppInput label="Standard Input" placeholder="Type something..." />
          <AppInput 
            label="Error Input" 
            placeholder="Error state" 
            errorText="This field is required" 
          />
        </AppCard>

        {/* 全局组件测试 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Global Components</AppText>
          <AppDivider />
          <AppButton 
            onPress={() => show('Success Toast!', 'success')} 
            style={styles.button}
          >
            Show Success Toast
          </AppButton>
          <AppButton 
            onPress={() => show('Error occurred', 'error')} 
            style={styles.button}
          >
            Show Error Toast
          </AppButton>
          <AppButton onPress={triggerLoading} style={styles.button}>
            Trigger Fullscreen Loading
          </AppButton>
          <AppButton 
            onPress={() => bottomSheetRef.current?.snapToIndex(1)} 
            style={styles.button}
          >
            Open Bottom Sheet
          </AppButton>
        </AppCard>

        {/* 图标 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Icons</AppText>
          <AppDivider />
          <View style={styles.iconRow}>
            <AppIcon name="home" />
            <AppIcon name="map" color={colors.primary} />
            <AppIcon name="camera" size={32} />
            <AppIcon name="heart" color={colors.error} />
          </View>
        </AppCard>

        {/* 标签与徽章 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Badges & Tags</AppText>
          <AppDivider />
          <View style={styles.row}>
            <AppBadge>1</AppBadge>
            <AppBadge color={colors.success}>Go</AppBadge>
            <AppBadge size="sm">99+</AppBadge>
          </View>
          <View style={[styles.row, { marginTop: SPACING.md }]}>
            <AppTag label="美食" selected />
            <AppTag label="文化" />
            <AppTag label="自然" />
          </View>
        </AppCard>

        {/* 骨架屏 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Skeletons</AppText>
          <AppDivider />
          <AppSkeleton width="60%" height={24} style={{ marginBottom: SPACING.sm }} />
          <AppSkeleton width="100%" height={100} borderRadius={8} />
        </AppCard>

        {/* 对话框测试 */}
        <AppCard style={styles.section}>
          <AppText variant="h3">Dialogs</AppText>
          <AppDivider />
          <AppButton 
            onPress={() => setShowConfirm(true)} 
            style={styles.button}
          >
            Show Confirm Dialog
          </AppButton>
        </AppCard>

        <View style={{ height: 100 }} />
      </ScrollView>

      <LoadingOverlay visible={loading} />
      
      <AppBottomSheet 
        ref={bottomSheetRef}
        index={-1}
        snapPoints={['25%', '50%', '90%']}
      >
        <View style={styles.sheetContent}>
          <AppText variant="h3">Bottom Sheet Content</AppText>
          <AppText style={{ marginVertical: 20 }}>
            This is a performant bottom sheet powered by @gorhom/bottom-sheet.
          </AppText>
          <AppButton onPress={() => bottomSheetRef.current?.snapToIndex(-1)}>
            Close
          </AppButton>
        </View>
      </AppBottomSheet>

      <ConfirmDialog
        visible={showConfirm}
        title="确认操作"
        content="这是一个确认对话框的示例，你确定要继续吗？"
        onConfirm={() => {
          setShowConfirm(false);
          show('操作已确认', 'success');
        }}
        onCancel={() => setShowConfirm(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  title: {
    marginVertical: SPACING.xxl,
  },
  section: {
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  button: {
    marginTop: SPACING.md,
  },
  iconRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  sheetContent: {
    padding: SPACING.xl,
    alignItems: 'center',
  },
});
