import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('talentiq_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('talentiq_theme', theme);
  }, [theme]);

  const toggleTheme = () => setThemeState((t) => (t === 'light' ? 'dark' : 'light'));
  const setTheme = (t: Theme) => setThemeState(t);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

export function useChartPalette() {
  const { theme } = useTheme();
  if (theme === 'dark') {
    return {
      colors: ['#F6F5F0', '#83BD99', '#A8D4B7', '#D6C8B2', '#9FB0B6', '#D58C7A', '#B7B1C7'],
      grid: '#343537',
      axis: '#A0A09A',
      tooltipBg: '#252628',
      tooltipBorder: '#414244',
      tooltipText: '#F6F5F0',
      primary: '#F6F5F0',
      accent: '#83BD99',
      accentSoft: 'rgba(131,189,153,0.18)',
      warning: '#D4AC72',
      danger: '#D58C7A',
    };
  }
  return {
    colors: ['#252628', '#83BD99', '#43865E', '#C5B49A', '#87969C', '#B96F59', '#9C96AD'],
    grid: '#E4E4DC',
    axis: '#656560',
    tooltipBg: '#FFFFFF',
    tooltipBorder: '#D8D8D0',
    tooltipText: '#252628',
    primary: '#252628',
    accent: '#83BD99',
    accentSoft: 'rgba(131,189,153,0.2)',
    warning: '#A97A3F',
    danger: '#B96F59',
  };
}
