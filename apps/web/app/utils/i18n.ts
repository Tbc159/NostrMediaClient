/**
 * The interface's two languages, as pure functions.
 *
 * The texts live in `i18n/<locale>.json`, English being the reference: a key
 * missing from Italian falls back to English, and a key missing everywhere
 * shows itself, so a gap is visible instead of silent. Kept apart from the
 * composable so the tests can run without Nuxt.
 */

export const LOCALES = ['en', 'it'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'

export type Dictionary = { [key: string]: string | Dictionary }

const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value)

/**
 * The language to start with: the one saved in this browser, else the first
 * of the browser's languages we speak, else English.
 */
export function initialLocale(saved: string | null, browser: readonly string[]): Locale {
  if (isLocale(saved)) return saved
  for (const tag of browser) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
  }
  return DEFAULT_LOCALE
}

/** The string at a dotted path, or undefined when the path does not end on a string. */
export function lookup(dictionary: Dictionary, key: string): string | undefined {
  let node: string | Dictionary | undefined = dictionary
  for (const part of key.split('.')) {
    if (node === undefined || typeof node === 'string') return undefined
    node = node[part]
  }
  return typeof node === 'string' ? node : undefined
}

/** `{name}` placeholders replaced by their values; unknown ones are left as written. */
export function interpolate(text: string, params?: Record<string, string | number>): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  )
}

export function translate(
  dictionaries: Record<Locale, Dictionary>,
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
): string {
  const text = lookup(dictionaries[locale], key) ?? lookup(dictionaries[DEFAULT_LOCALE], key) ?? key
  return interpolate(text, params)
}

/** Every dotted key that ends on a string: what the parity test compares. */
export function keysOf(dictionary: Dictionary, prefix = ''): string[] {
  return Object.entries(dictionary).flatMap(([name, value]) => {
    const path = prefix ? `${prefix}.${name}` : name
    return typeof value === 'string' ? [path] : keysOf(value, path)
  })
}
