import React from 'react';
import { StyleSheet, View, ScrollView, Pressable } from 'react-native';
import { AppText } from '../../components/atoms/AppText';
import { useAppTheme } from '../../theme/ThemeProvider';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TripsStackParamList } from '../../navigation/TripsStack';
import { SPACING, ROUNDNESS, SHADOWS } from '../../constants/theme';

type Props = {
  navigation: NativeStackNavigationProp<TripsStackParamList, 'TripList'>;
};

export const TripListScreen: React.FC<Props> = ({ navigation }) => {
  const { colors } = useAppTheme();
  const mainStackNav = navigation.getParent()?.getParent();

  // Mock 已生成的行程
  const trips = [
    { id: 'mock-1', title: '东京樱花之旅', cities: ['东京'], date: '2026-04-01 ~ 04-05' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <AppText variant="h2" style={styles.title}>
          已生成的行程
        </AppText>
        <AppText variant="body" color={colors.textSecondary} style={styles.subtitle}>
          点击查看行程详情
        </AppText>
      </View>

      {trips.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...SHADOWS.card }]}>
          <AppText variant="body" color={colors.textHint} align="center">
            暂无行程，去「首页」生成你的第一个行程吧
          </AppText>
        </View>
      ) : (
        trips.map((trip) => (
          <Pressable
            key={trip.id}
            onPress={() => mainStackNav?.navigate('TripDetail', { tripId: trip.id })}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                opacity: pressed ? 0.92 : 1,
                ...(pressed ? SHADOWS.cardPressed : SHADOWS.card),
              },
            ]}
          >
            <AppText variant="h3" style={styles.cardTitle}>
              {trip.title}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary}>
              {trip.cities.join(' · ')}
            </AppText>
            <AppText variant="caption" color={colors.textHint} style={styles.cardDate}>
              {trip.date}
            </AppText>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.xxxl,
  },
  header: { marginBottom: SPACING.xl },
  title: { marginBottom: SPACING.xs },
  subtitle: { lineHeight: 22 },
  empty: {
    padding: SPACING.xxl,
    borderRadius: ROUNDNESS.cardLarge,
  },
  card: {
    padding: SPACING.xl,
    borderRadius: ROUNDNESS.cardLarge,
    marginBottom: SPACING.lg,
    overflow: 'hidden',
  },
  cardTitle: { marginBottom: SPACING.xs },
  cardDate: { marginTop: SPACING.xs },
});
