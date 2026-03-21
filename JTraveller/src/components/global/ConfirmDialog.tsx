import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../constants/theme';
import { AppText } from '../atoms/AppText';
import { AppButton } from '../atoms/AppButton';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  content: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDanger?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  title,
  content,
  confirmLabel = '确定',
  cancelLabel = '取消',
  onConfirm,
  onCancel,
  isDanger = false,
}) => {
  const { colors } = useAppTheme();

  if (!visible) return null;

  return (
    <View style={styles.overlay}>
      <View style={[styles.dialog, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="h3" style={styles.title}>
          {title}
        </AppText>
        <AppText variant="body" style={styles.content}>
          {content}
        </AppText>
        <View style={styles.actions}>
          <AppButton
            variant="ghost"
            onPress={onCancel}
            style={styles.button}
          >
            {cancelLabel}
          </AppButton>
          <AppButton
            variant={isDanger ? 'danger' : 'primary'}
            onPress={onConfirm}
            style={styles.button}
          >
            {confirmLabel}
          </AppButton>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: SPACING.xl,
  },
  dialog: {
    width: '100%',
    borderRadius: 16,
    padding: SPACING.xl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  title: {
    marginBottom: SPACING.md,
  },
  content: {
    marginBottom: SPACING.xl,
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  button: {
    marginLeft: SPACING.sm,
    minWidth: 80,
  },
});
