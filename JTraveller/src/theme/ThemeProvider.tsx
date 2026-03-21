import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MD3LightTheme, MD3DarkTheme, PaperProvider } from 'react-native-paper';
import {
  ACCENT_PRESETS,
  COLORS,
  DEFAULT_ACCENT_ID,
  ROUNDNESS,
  type AccentPresetId,
} from '../constants/theme';

type ThemeType = 'light' | 'dark';
export type AppearanceMode = 'system' | 'light' | 'dark';

const STORAGE_APPEARANCE = '@jtraveller_appearance';
const STORAGE_ACCENT = '@jtraveller_accent_id';

interface ThemeContextType {
  theme: ThemeType;
  isDark: boolean;
  colors: (typeof COLORS)['light'];
  appearance: AppearanceMode;
  setAppearance: (mode: AppearanceMode) => void;
  accentPresetId: AccentPresetId;
  setAccentPresetId: (id: AccentPresetId) => void;
  accentPresets: typeof ACCENT_PRESETS;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [appearance, setAppearanceState] = useState<AppearanceMode>('system');
  const [accentPresetId, setAccentPresetIdState] = useState<AccentPresetId>(DEFAULT_ACCENT_ID);

  useEffect(() => {
    void (async () => {
      try {
        const [rawAppearance, rawAccent] = await Promise.all([
          AsyncStorage.getItem(STORAGE_APPEARANCE),
          AsyncStorage.getItem(STORAGE_ACCENT),
        ]);
        if (rawAppearance === 'light' || rawAppearance === 'dark' || rawAppearance === 'system') {
          setAppearanceState(rawAppearance);
        }
        const validIds = new Set(ACCENT_PRESETS.map((p) => p.id));
        if (rawAccent && validIds.has(rawAccent as AccentPresetId)) {
          setAccentPresetIdState(rawAccent as AccentPresetId);
        }
      } catch {
        /* 使用默认主题 */
      }
    })();
  }, []);

  const setAppearance = useCallback((mode: AppearanceMode) => {
    setAppearanceState(mode);
    void AsyncStorage.setItem(STORAGE_APPEARANCE, mode);
  }, []);

  const setAccentPresetId = useCallback((id: AccentPresetId) => {
    setAccentPresetIdState(id);
    void AsyncStorage.setItem(STORAGE_ACCENT, id);
  }, []);

  const resolvedTheme: ThemeType = useMemo(() => {
    if (appearance === 'system') {
      return systemColorScheme === 'dark' ? 'dark' : 'light';
    }
    return appearance;
  }, [appearance, systemColorScheme]);

  const isDark = resolvedTheme === 'dark';

  const preset = useMemo(
    () => ACCENT_PRESETS.find((p) => p.id === accentPresetId) ?? ACCENT_PRESETS[0],
    [accentPresetId],
  );

  const currentColors = useMemo(() => {
    const base = isDark ? COLORS.dark : COLORS.light;
    return {
      ...base,
      primary: isDark ? preset.primaryDark : preset.primaryLight,
      secondary: isDark ? preset.secondaryDark : preset.secondaryLight,
    };
  }, [isDark, preset]);

  const toggleTheme = useCallback(() => {
    const next: AppearanceMode = isDark ? 'light' : 'dark';
    setAppearance(next);
  }, [isDark, setAppearance]);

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
        roundness: ROUNDNESS.cardSmall / 4,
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

  const value = useMemo(
    () => ({
      theme: resolvedTheme,
      isDark,
      colors: currentColors,
      appearance,
      setAppearance,
      accentPresetId,
      setAccentPresetId,
      accentPresets: ACCENT_PRESETS,
      toggleTheme,
    }),
    [
      resolvedTheme,
      isDark,
      currentColors,
      appearance,
      setAppearance,
      accentPresetId,
      setAccentPresetId,
      toggleTheme,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>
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
