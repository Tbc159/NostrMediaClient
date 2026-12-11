import { getKindDefinition } from '@nmc/nostr-core'

/**
 * A kind's readable name, in the plural, for the filters and the counts.
 *
 * The registry already carries a `name`, but it is a technical identifier in
 * the singular (`post-immagini`, `rsvp-calendario`): fine in the logs, not
 * under a number in the interface. Here is the form that reads, with a
 * fallback on the registry's name for the kinds added in future and not yet
 * translated — so registering a new one makes it appear at once, with the raw
 * label though it may be. The readable names live in the i18n files, under `kinds`.
 */
export function etichettaKind(kind: number, t?: (key: string) => string): string {
  const key = `kinds.${kind}`
  const translated = t?.(key)
  if (translated && translated !== key) return translated
  return getKindDefinition(kind)?.name ?? `kind ${kind}`
}

/** The NIP or BUD that defines the kind, to show where it comes from. */
export function nipDelKind(kind: number): string | undefined {
  return getKindDefinition(kind)?.nip
}
