import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { useAppTheme } from '../theme/ThemeProvider';

export type ProfileStackParamList = {
  Profile: undefined;
  Settings: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export const ProfileStack = () => {
  const { colors } = useAppTheme();
  return (
  <Stack.Navigator
    initialRouteName="Profile"
    screenOptions={{
      headerShown: true,
      animation: 'slide_from_right',
      headerStyle: { backgroundColor: colors.surface },
      headerTintColor: colors.textPrimary,
      headerTitleStyle: { color: colors.textPrimary },
    }}
  >
    <Stack.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ title: '我的' }}
    />
    <Stack.Screen
      name="Settings"
      component={SettingsScreen}
      options={{ title: '设置' }}
    />
  </Stack.Navigator>
  );
};
