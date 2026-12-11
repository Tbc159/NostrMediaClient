import en from '~~/i18n/en.json'
import it from '~~/i18n/it.json'

import { DEFAULT_LOCALE, translate, type Dictionary, type Locale } from '~/utils/i18n'

const dictionaries: Record<Locale, Dictionary> = { en, it }

export const LOCALE_STORAGE_KEY = 'nostrpad:locale'

/**
 * The interface language and `t()`, its translator.
 *
 * The language is shared state: changing it in the settings changes every
 * text on screen at once. It is chosen by the `preferences` plugin before the
 * first render, from what this browser saved or from its languages.
 */
export function useI18n() {
  const locale = useState<Locale>('locale', () => DEFAULT_LOCALE)

  const t = (key: string, params?: Record<string, string | number>): string =>
    translate(dictionaries, locale.value, key, params)

  function setLocale(next: Locale): void {
    locale.value = next
    if (import.meta.client) {
      localStorage.setItem(LOCALE_STORAGE_KEY, next)
      document.documentElement.lang = next
    }
  }

  return { locale, t, setLocale }
}
