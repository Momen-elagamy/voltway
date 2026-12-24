import { createContext, useContext } from 'react';
import { translate, translateParams } from './i18n';

export const UiContext = createContext(null);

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
