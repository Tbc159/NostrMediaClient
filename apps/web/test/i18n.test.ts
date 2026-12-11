import { describe, expect, it } from 'vitest'

import en from '../i18n/en.json'
import itDictionary from '../i18n/it.json'
import { initialLocale, interpolate, keysOf, lookup, translate } from '../app/utils/i18n'

describe('the two dictionaries', () => {
  it('have exactly the same keys', () => {
    expect(keysOf(itDictionary).sort()).toEqual(keysOf(en).sort())
  })

  it('have no empty text', () => {
    for (const d of [en, itDictionary]) {
      for (const key of keysOf(d)) expect(lookup(d, key)?.trim(), key).not.toBe('')
    }
  })
})

describe('initialLocale', () => {
  it('prefers what this browser saved', () => {
    expect(initialLocale('it', ['en-US'])).toBe('it')
  })
  it('ignores a saved value it does not know', () => {
    expect(initialLocale('fr', ['it-IT'])).toBe('it')
  })
  it('takes the first browser language it speaks', () => {
    expect(initialLocale(null, ['de-DE', 'it-CH', 'en'])).toBe('it')
  })
  it('falls back to English', () => {
    expect(initialLocale(null, ['de', 'fr'])).toBe('en')
  })
})

describe('translate', () => {
  const dictionaries = {
    en: { a: { b: 'Hello {name}' }, only: 'English' },
    it: { a: { b: 'Ciao {name}' } },
  }

  it('reads a dotted key and fills the placeholders', () => {
    expect(translate(dictionaries, 'it', 'a.b', { name: 'Pippo' })).toBe('Ciao Pippo')
  })
  it('falls back to English, then to the key itself', () => {
    expect(translate(dictionaries, 'it', 'only')).toBe('English')
    expect(translate(dictionaries, 'it', 'missing.key')).toBe('missing.key')
  })
  it('leaves unknown placeholders as written', () => {
    expect(interpolate('{a} and {b}', { a: 1 })).toBe('1 and {b}')
  })
})
