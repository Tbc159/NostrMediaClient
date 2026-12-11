import { initialLocale } from '~/utils/i18n'

/**
 * Language and theme, before the first render: a page that starts in English
 * and switches to Italian a moment later, or flashes white in a dark room,
 * looks broken.
 */
export default defineNuxtPlugin(() => {
  const { setLocale } = useI18n()
  setLocale(initialLocale(localStorage.getItem(LOCALE_STORAGE_KEY), navigator.languages ?? []))

  const { setTheme } = useTheme()
  const saved = localStorage.getItem(THEME_STORAGE_KEY)
  setTheme(saved === 'light' || saved === 'dark' ? saved : 'system')
})
