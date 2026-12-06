'use client';

import en from '@/locales/en.json';
import hi from '@/locales/hi.json';
import ja from '@/locales/ja.json';
import { useOfficeStore } from '@/store/office-store';

export type SupportedLanguage = 'en' | 'hi' | 'ja';
export type TranslationDict = typeof en;

const DICTIONARIES: Record<SupportedLanguage, TranslationDict> = {
  en,
  hi,
  ja,
};

export function getDictionary(lang: SupportedLanguage): TranslationDict {
  return DICTIONARIES[lang] || en;
}

export function useTranslations(): TranslationDict {
  const language = useOfficeStore((s) => s.language);
  return getDictionary(language);
}
