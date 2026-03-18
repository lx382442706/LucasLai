import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainTabNavigator } from './MainTabNavigator';
import { TripDetailScreen } from '../screens/trips/TripDetailScreen';
import { TripGeneratingScreen } from '../screens/trips/TripGeneratingScreen';
import { TripGenerateParamsScreen } from '../screens/trips/TripGenerateParamsScreen';
import { POIDetailScreen } from '../screens/modals/POIDetailScreen';
import { POISearchScreen } from '../screens/modals/POISearchScreen';
import { useAppTheme } from '../theme/ThemeProvider';

export type MainStackParamList = {
  MainTabs: undefined;
  TripDetail: { tripId: string };
  TripGenerating: { tripId: string };
  TripGenerateParams: { tripId?: string };
  POIDetail: { poiId: string };
  POISearch: { tripId?: string };
};

const Stack = createNativeStackNavigator<MainStackParamList>();

export const MainStack = () => {
  const { colors } = useAppTheme();
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: true,
        animation: 'slide_from_right',
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: { color: colors.textPrimary },
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="TripDetail"
        component={TripDetailScreen}
        options={{ title: '行程详情' }}
      />
      <Stack.Screen
        name="TripGenerating"
        component={TripGeneratingScreen}
        options={{ title: '生成中', headerBackVisible: false }}
      />
      <Stack.Screen
        name="TripGenerateParams"
        component={TripGenerateParamsScreen}
        options={{ title: '生成参数' }}
      />
      <Stack.Screen
        name="POIDetail"
        component={POIDetailScreen}
        options={{
          presentation: 'modal',
          title: 'POI 详情',
        }}
      />
      <Stack.Screen
        name="POISearch"
        component={POISearchScreen}
        options={{
          presentation: 'modal',
          title: '搜索 POI',
        }}
      />
    </Stack.Navigator>
  );
};
