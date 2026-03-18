import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { TravelHomeScreen } from '../screens/travel/TravelHomeScreen';
import { FlightSearchScreen } from '../screens/travel/FlightSearchScreen';
import { CurrencyScreen } from '../screens/travel/CurrencyScreen';
import { VisaScreen } from '../screens/travel/VisaScreen';
import { useAppTheme } from '../theme/ThemeProvider';

export type TravelStackParamList = {
  TravelHome: undefined;
  FlightSearch: undefined;
  Currency: undefined;
  Visa: undefined;
};

const Stack = createNativeStackNavigator<TravelStackParamList>();

export const TravelStack = () => {
  const { colors } = useAppTheme();
  return (
  <Stack.Navigator
    initialRouteName="TravelHome"
    screenOptions={{
      headerShown: true,
      animation: 'slide_from_right',
      headerStyle: { backgroundColor: colors.surface },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { color: colors.textPrimary },
    }}
  >
    <Stack.Screen
      name="TravelHome"
      component={TravelHomeScreen}
      options={{ title: '出行' }}
    />
    <Stack.Screen
      name="FlightSearch"
      component={FlightSearchScreen}
      options={{ title: '航班搜索' }}
    />
    <Stack.Screen
      name="Currency"
      component={CurrencyScreen}
      options={{ title: '汇率换算' }}
    />
    <Stack.Screen
      name="Visa"
      component={VisaScreen}
      options={{ title: '签证查询' }}
    />
  </Stack.Navigator>
  );
};
