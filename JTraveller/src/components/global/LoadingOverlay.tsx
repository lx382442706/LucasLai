import React from 'react';
import { View, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING, ROUNDNESS, SHADOWS } from '../../constants/theme';

interface LoadingOverlayProps {
  visible: boolean;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ visible }) => {
  const { colors } = useAppTheme();

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.container}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, ...SHADOWS.card }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    padding: SPACING.xxl,
    borderRadius: ROUNDNESS.cardLarge,
    borderWidth: 1,
    elevation: 2,
  },
});
