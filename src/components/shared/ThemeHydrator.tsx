'use client';

import { useEffect } from 'react';
import { getSetting } from '@/lib/storage/db';
import { useOfficeStore } from '@/store/office-store';

export function ThemeHydrator() {
  const setThemeMode = useOfficeStore((s) => s.setThemeMode);
  const setLanguage = useOfficeStore((s) => s.setLanguage);
  const setFontScale = useOfficeStore((s) => s.setFontScale);

  useEffect(() => {
    void (async () => {
      const [savedTheme, savedLang, savedFont] = await Promise.all([
        getSetting<'light' | 'dark'>('themeMode', 'light'),
        getSetting<'en' | 'hi' | 'ja'>('language', 'en'),
        getSetting<number>('fontScale', 16),
      ]);
      setThemeMode(savedTheme);
      setLanguage(savedLang || 'en');
      setFontScale(typeof savedFont === 'number' ? savedFont : 16);
    })();
  }, [setThemeMode, setLanguage, setFontScale]);

  return null;
}
