import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { MD3LightTheme, MD3DarkTheme, PaperProvider } from 'react-native-paper';
import { COLORS, ROUNDNESS } from '../constants/theme';

type ThemeType = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeType;
  isDark: boolean;
  colors: typeof COLORS.light;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeType>(systemColorScheme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    if (systemColorScheme && (systemColorScheme === 'light' || systemColorScheme === 'dark')) {
      setTheme(systemColorScheme);
    }
  }, [systemColorScheme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const isDark = theme === 'dark';
  const currentColors = isDark ? COLORS.dark : COLORS.light;

  // 适配 React Native Paper 的主题
  const paperTheme = isDark
    ? {
        ...MD3DarkTheme,
        colors: {
          ...MD3DarkTheme.colors,
          primary: currentColors.primary,
          secondary: currentColors.secondary,
          background: currentColors.background,
          surface: currentColors.surface,
          error: currentColors.error,
        },
        roundness: ROUNDNESS.cardSmall / 4, // Paper roundness factor
      }
    : {
        ...MD3LightTheme,
        colors: {
          ...MD3LightTheme.colors,
          primary: currentColors.primary,
          secondary: currentColors.secondary,
          background: currentColors.background,
          surface: currentColors.surface,
          error: currentColors.error,
        },
        roundness: ROUNDNESS.cardSmall / 4,
      };

  return (
    <ThemeContext.Provider value={{ theme, isDark, colors: currentColors, toggleTheme }}>
      <PaperProvider theme={paperTheme}>{children}</PaperProvider>
    </ThemeContext.Provider>
  );
};

export const useAppTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return context;
};
