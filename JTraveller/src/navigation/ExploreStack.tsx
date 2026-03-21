import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { InspirationHomeScreen } from '../screens/explore/InspirationHomeScreen';
import { ImportInspirationScreen } from '../screens/explore/ImportInspirationScreen';
import { MyInspirationsScreen } from '../screens/explore/MyInspirationsScreen';
import { CityFilterScreen } from '../screens/explore/CityFilterScreen';
import { CardSwipeScreen } from '../screens/explore/CardSwipeScreen';
import { SwipeResultScreen } from '../screens/explore/SwipeResultScreen';
import { useAppTheme } from '../theme/ThemeProvider';

export type ExploreStackParamList = {
  InspirationHome: undefined;
  ImportInspiration: undefined;
  MyInspirations: undefined;
  CityFilter: undefined;
  CardSwipe: undefined;
  SwipeResult: undefined;
};

const Stack = createNativeStackNavigator<ExploreStackParamList>();

export const ExploreStack = () => {
  const { colors } = useAppTheme();
  return (
  <Stack.Navigator
    initialRouteName="InspirationHome"
    screenOptions={{
      headerShown: true,
      animation: 'slide_from_right',
      headerStyle: { backgroundColor: colors.surface },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { color: colors.textPrimary },
    }}
  >
    <Stack.Screen
      name="InspirationHome"
      component={InspirationHomeScreen}
      options={{ title: '首页' }}
    />
    <Stack.Screen
      name="ImportInspiration"
      component={ImportInspirationScreen}
      options={{ title: '导入灵感' }}
    />
    <Stack.Screen
      name="MyInspirations"
      component={MyInspirationsScreen}
      options={{ title: '我的灵感' }}
    />
    <Stack.Screen
      name="CityFilter"
      component={CityFilterScreen}
      options={{ title: '城市筛选' }}
    />
    <Stack.Screen
      name="CardSwipe"
      component={CardSwipeScreen}
      options={{ title: '卡片滑动' }}
    />
    <Stack.Screen
      name="SwipeResult"
      component={SwipeResultScreen}
      options={{ title: '决策汇总' }}
    />
  </Stack.Navigator>
  );
};
