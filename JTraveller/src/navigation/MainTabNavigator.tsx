import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAppTheme } from '../theme/ThemeProvider';
import { ExploreStack } from './ExploreStack';
import { TripsStack } from './TripsStack';
import { TravelStack } from './TravelStack';
import { ProfileStack } from './ProfileStack';

export type MainTabParamList = {
  Explore: undefined;
  Trips: undefined;
  Travel: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

export const MainTabNavigator = () => {
  const { colors } = useAppTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textHint,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: {
          fontSize: 12,
        },
      }}
    >
      <Tab.Screen
        name="Explore"
        component={ExploreStack}
        options={{
          tabBarLabel: '探索',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="compass" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Trips"
        component={TripsStack}
        options={{
          tabBarLabel: '行程',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="map-marker-multiple" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Travel"
        component={TravelStack}
        options={{
          tabBarLabel: '出行',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="airplane" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          tabBarLabel: '我的',
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="account" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

// 使用 @expo/vector-icons 的 MaterialCommunityIcons
const TabIcon: React.FC<{ name: string; color: string; size: number }> = ({
  name,
  color,
  size,
}) => {
  const MaterialCommunityIcons = require('@expo/vector-icons/MaterialCommunityIcons').default;
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
};
