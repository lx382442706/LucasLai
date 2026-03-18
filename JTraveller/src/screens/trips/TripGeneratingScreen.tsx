import React from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { AppText } from '../../components/atoms/AppText';
import { useAppTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../constants/theme';

export const TripGeneratingScreen: React.FC = () => {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText variant="body" color={colors.textSecondary} style={styles.text}>
        正在生成行程...
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    marginTop: SPACING.lg,
  },
});
