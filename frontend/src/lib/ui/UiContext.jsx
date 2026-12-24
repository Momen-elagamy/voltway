import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translate, translateLabel, translateParams } from './i18n';

const UiContext = createContext(null);

function read(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function UiProvider({ children }) {
  const [theme, setTheme] = useState(() => read('vw.theme', 'light'));
  const [lang, setLang] = useState(() => read('vw.lang', 'en'));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    try { localStorage.setItem('vw.theme', theme); } catch { /* ignore */ }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    /* dir stays ltr on the shell until a screen is ported: a converted screen
       sets its own dir on its container, so no unported screen flips to RTL
       with English still inside it. */
    root.dir = 'ltr';
    try { localStorage.setItem('vw.lang', lang); } catch { /* ignore */ }
  }, [lang]);

  const value = useMemo(() => ({
    theme,
    lang,
    dir: lang === 'ar' ? 'rtl' : 'ltr',
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    toggleLang: () => setLang((l) => (l === 'ar' ? 'en' : 'ar')),
    t: (key, fallback) => translate(lang, key, fallback),
    tf: (key, params) => translateParams(lang, key, params),
    tl: (label) => translateLabel(lang, label),
  }), [theme, lang]);

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) {
    return {
      theme: 'light',
      lang: 'en',
      dir: 'ltr',
      toggleTheme: () => {},
      toggleLang: () => {},
      t: (key, fallback) => translate('en', key, fallback),
      tf: (key, params) => translateParams('en', key, params),
      tl: (label) => label,
    };
  }
  return ctx;
}
