import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import { setThemePreference } from './db';

const palettes = {
  light: {
    primary: '#2563EB',
    bg: '#F4F6FA',
    card: '#FFFFFF',
    text: '#111827',
    muted: '#6B7280',
    border: '#E5E7EB',
    income: '#16A34A',
    expense: '#DC2626',
    transfer: '#2563EB',
    softPrimary: '#EFF6FF',
  },
  dark: {
    primary: '#60A5FA',
    bg: '#111827',
    card: '#1F2937',
    text: '#F9FAFB',
    muted: '#9CA3AF',
    border: '#374151',
    income: '#4ADE80',
    expense: '#F87171',
    transfer: '#60A5FA',
    softPrimary: '#263B5B',
  },
};

const ThemeContext = createContext(null);

export function ThemeProvider({ initialMode, children }) {
  const [mode, setMode] = useState(initialMode);
  const colors = palettes[mode];

  useEffect(() => {
    Appearance.setColorScheme(mode);
  }, [mode]);

  const value = useMemo(() => ({
    mode,
    colors,
    setMode: async (nextMode) => {
      await setThemePreference(nextMode);
      setMode(nextMode);
    },
  }), [mode, colors]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used within ThemeProvider');
  return theme;
}

export const categoryColors = [
  '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6',
  '#3B82F6', '#6366F1', '#A855F7', '#EC4899', '#64748B',
];

export const typeColor = (type, colors = palettes.light) =>
  type === 'income' ? colors.income : type === 'expense' ? colors.expense : colors.transfer;
