export type ThemeChoice = 'system' | 'light' | 'dark'

export const THEME_STORAGE_KEY = 'nostrpad:theme'

/**
 * Light, dark, or whatever the system says.
 *
 * «System» removes the attribute and lets the CSS media query decide; the
 * other two pin it with `data-theme` on <html>, which the stylesheet prefers.
 */
export function useTheme() {
  const theme = useState<ThemeChoice>('theme', () => 'system')

  function apply(choice: ThemeChoice): void {
    if (!import.meta.client) return
    const html = document.documentElement
    if (choice === 'system') html.removeAttribute('data-theme')
    else html.setAttribute('data-theme', choice)
  }

  function setTheme(next: ThemeChoice): void {
    theme.value = next
    apply(next)
    if (import.meta.client) localStorage.setItem(THEME_STORAGE_KEY, next)
  }

  /** What is on screen now, for a toggle that has to show the other one. */
  const effective = (): 'light' | 'dark' => {
    if (theme.value !== 'system') return theme.value
    return import.meta.client && matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }

  return { theme, setTheme, apply, effective }
}
