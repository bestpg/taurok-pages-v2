import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Lang = 'de' | 'en';

/** A string available in both supported languages. */
export interface L10n {
  de: string;
  en: string;
}

/** Resolve a bilingual string for a given language. */
export const l = (value: L10n, lang: Lang): string => value[lang];

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggle: () => void;
  /** Resolve a bilingual value for the active language. */
  t: (value: L10n) => string;
}

const I18nContext = createContext<I18nValue | null>(null);
const STORAGE_KEY = 'taurok.lang';

function readInitialLang(): Lang {
  if (typeof window === 'undefined') return 'de';
  return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'de';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const toggle = useCallback(
    () => setLangState((prev) => (prev === 'de' ? 'en' : 'de')),
    [],
  );
  const t = useCallback((value: L10n) => value[lang], [lang]);

  const value = useMemo<I18nValue>(
    () => ({ lang, setLang, toggle, t }),
    [lang, setLang, toggle, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within LanguageProvider');
  return ctx;
}