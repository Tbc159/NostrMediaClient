import {
  podcastMetadataDefinition,
  type PodcastMetadataInput,
} from '../kinds/definitions/podcast.js'
import { fondiTag, tagAggiuntivi } from '../kinds/preservation.js'
import type { EventTemplate, NostrEvent } from '../kinds/types.js'

/**
 * The podcast card with its `podcast:guid` written in, for a card that has none.
 *
 * Until the card pins it, the show's identity is computed from the feed's
 * address — and an address can change. Written once, at the first feed
 * publication, it stays put whatever the address does later. Every other tag
 * of the card is kept as it was. `null` when the card already has one: an
 * identity is never rewritten.
 */
export function schedaConGuid(
  scheda: NostrEvent,
  podcastGuid: string,
  now: number,
): EventTemplate | null {
  const dati = podcastMetadataDefinition.parse(scheda)
  if (dati.podcastGuid) return null
  const costruito = podcastMetadataDefinition.build(
    // The parse writes no key with an undefined value: what zod's type allows
    // (`role?: string | undefined`) never happens here.
    { ...dati, podcastGuid } as PodcastMetadataInput,
    { pubkey: scheda.pubkey, now },
  )
  return { ...costruito, tags: fondiTag(costruito.tags, tagAggiuntivi(scheda, costruito)) }
}
