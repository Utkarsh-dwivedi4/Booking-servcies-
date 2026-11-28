import { createContext, useContext, useEffect, useState } from 'react';

export const THEMES = [
  { id: 'ivory', name: 'Ivory Executive', mode: 'Light', swatch: '#2D5A3D' },
  { id: 'graphite', name: 'Graphite', mode: 'Dark', swatch: '#C9A96E' },
  { id: 'midnight', name: 'Midnight', mode: 'Dark', swatch: '#3D9B8F' },
  { id: 'sandstone', name: 'Sandstone', mode: 'Light', swatch: '#6B7F3B' },
  { id: 'clean', name: 'Clean Light', mode: 'Light', swatch: '#2D6A4F' },
];

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('driveease_theme');
    return THEMES.some((t) => t.id === saved) ? saved : 'ivory';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('driveease_theme', theme);
  }, [theme]);

  const currentTheme = THEMES.find((t) => t.id === theme) || THEMES[0];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, currentTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
