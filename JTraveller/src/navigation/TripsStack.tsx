import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TripListScreen } from '../screens/trips/TripListScreen';
import { useAppTheme } from '../theme/ThemeProvider';

export type TripsStackParamList = {
  TripList: undefined;
};

const Stack = createNativeStackNavigator<TripsStackParamList>();

export const TripsStack = () => {
  const { colors } = useAppTheme();
  return (
  <Stack.Navigator
    initialRouteName="TripList"
    screenOptions={{
      headerShown: true,
      animation: 'slide_from_right',
      headerStyle: { backgroundColor: colors.surface },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { color: colors.textPrimary },
    }}
  >
    <Stack.Screen
      name="TripList"
      component={TripListScreen}
      options={{ title: '行程' }}
    />
  </Stack.Navigator>
  );
};
