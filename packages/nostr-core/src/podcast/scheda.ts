import {
  podcastMetadataDefinition,
  type PodcastMetadataInput,
} from '../kinds/definitions/podcast.js'
import { fondiTag, tagAggiuntivi } from '../kinds/preservation.js'
import type { EventTemplate, NostrEvent } from '../kinds/types.js'

/**
 * The podcast card with the feed's address and identity changed, every other
 * tag kept as it was.
 *
 * `feedUrl` replaces the stable address (empty removes it). `podcastGuid` is
 * written only when the card has none: an identity is never rewritten, and a
 * show that changed it would be another podcast for Podcast Index.
 */
export function schedaModificata(
  scheda: NostrEvent,
  cambi: { feedUrl?: string; podcastGuid?: string },
  now: number,
): EventTemplate {
  // The parse writes no key with an undefined value: what zod's type allows
  // (`role?: string | undefined`) never happens here.
  const input = { ...podcastMetadataDefinition.parse(scheda) } as PodcastMetadataInput
  if (cambi.feedUrl !== undefined) {
    if (cambi.feedUrl.trim()) input.feedUrl = cambi.feedUrl.trim()
    else delete input.feedUrl
  }
  if (cambi.podcastGuid && !input.podcastGuid) input.podcastGuid = cambi.podcastGuid
  const costruito = podcastMetadataDefinition.build(input, { pubkey: scheda.pubkey, now })
  // The other clients' tags stay; the old address does not, when it was changed.
  const tenuti = tagAggiuntivi(scheda, costruito).filter(
    (t) => cambi.feedUrl === undefined || t[0] !== 'feed',
  )
  return { ...costruito, tags: fondiTag(costruito.tags, tenuti) }
}

/**
 * The card with its `podcast:guid` written in, for a card that has none —
 * `null` when it has one already.
 *
 * Until the card pins it, the show's identity is computed from the feed's
 * address, and an address can change. Written once, at the first feed
 * publication, it stays put whatever the address does later.
 */
export function schedaConGuid(
  scheda: NostrEvent,
  podcastGuid: string,
  now: number,
): EventTemplate | null {
  if (podcastMetadataDefinition.parse(scheda).podcastGuid) return null
  return schedaModificata(scheda, { podcastGuid }, now)
}
