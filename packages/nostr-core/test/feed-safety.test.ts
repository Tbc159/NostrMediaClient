import { describe, expect, it } from 'vitest'

import {
  OP3_PREFIX,
  buildPodcastFeed,
  episodeGuid,
  episodiCheSparirebbero,
  op3Url,
  riassumiFeedPodcast,
  senzaOp3,
} from '../src/feed/index.js'
import { inputDaVoceDelFeed } from '../src/podcast/ripristino.js'
import { leggiFeedEsterno } from '../src/podcast/import.js'
import type { NostrEvent } from '../src/kinds/types.js'

const PK = 'ab'.repeat(32)
const card: NostrEvent = {
  id: 'c'.repeat(64),
  pubkey: PK,
  created_at: 1_800_000_000,
  kind: 10154,
  tags: [
    ['title', 'Show'],
    ['description', 'A show'],
    ['image', 'https://img.example/c.jpg'],
  ],
  content: '',
  sig: '0'.repeat(128),
}

function episode(n: number, guid?: string): NostrEvent {
  return {
    id: n.toString(16).padStart(64, '0'),
    pubkey: PK,
    created_at: 1_800_000_000 + n,
    kind: 54,
    tags: [
      ['title', `Ep. ${n}`],
      ['description', `Episode ${n}`],
      ['audio', `https://blossom.example/${n}.mp3`, 'audio/mpeg'],
      ...(guid ? [['i', `podcast:item:guid:${guid}`]] : []),
    ],
    content: '',
    sig: '0'.repeat(128),
  }
}

const build = (episodes: NostrEvent[], extra: { op3?: boolean } = {}) =>
  buildPodcastFeed({
    card,
    episodes,
    pubkey: PK,
    feedUrl: 'https://npub.nsite.run/feed.xml',
    ...extra,
  })

describe('no cap on the episodes', () => {
  it('keeps every episode of a long show', async () => {
    const many = Array.from({ length: 1700 }, (_, i) => episode(i + 1))
    const built = await build(many)
    expect(built.episodes).toHaveLength(1700)
    expect(built.truncated).toBe(0)
  })
})

describe('OP3 measurement', () => {
  it('prefixes the enclosure only, and leaves the GUIDs alone', async () => {
    const plain = await build([episode(1, 'g-1')])
    const measured = await build([episode(1, 'g-1')], { op3: true })
    expect(measured.xml).toContain(`url="${OP3_PREFIX}blossom.example/1.mp3"`)
    expect(plain.xml).toContain('url="https://blossom.example/1.mp3"')
    expect(measured.xml).toContain('>g-1</guid>')
  })

  it('goes back and forth between the file and its measured address', () => {
    expect(op3Url('https://a.example/x.mp3')).toBe('https://op3.dev/e/a.example/x.mp3')
    expect(op3Url('http://a.example/x.mp3')).toBe('https://op3.dev/e/http://a.example/x.mp3')
    expect(senzaOp3(op3Url('https://a.example/x.mp3'))).toBe('https://a.example/x.mp3')
    expect(senzaOp3(op3Url('http://a.example/x.mp3'))).toBe('http://a.example/x.mp3')
    expect(op3Url(op3Url('https://a.example/x.mp3'))).toBe('https://op3.dev/e/a.example/x.mp3')
  })
})

describe('what a republication would drop', () => {
  it('names the published episodes missing from the rebuilt feed', async () => {
    const published = riassumiFeedPodcast(
      (await build([episode(1, 'g-1'), episode(2, 'g-2'), episode(3)])).xml,
    )
    const rebuilt = await build([episode(1, 'g-1'), episode(3)])
    const lost = episodiCheSparirebbero(published, rebuilt)
    expect(lost.map((e) => e.id)).toEqual(['g-2'])
  })

  it('finds nothing missing when the same events come back', async () => {
    const events = [episode(1, 'g-1'), episode(2)]
    const published = riassumiFeedPodcast((await build(events)).xml)
    expect(episodiCheSparirebbero(published, await build(events))).toEqual([])
    expect(episodeGuid(events[1]!)).toBe(events[1]!.id)
  })
})

describe('putting an episode back from the published feed', () => {
  it('keeps its GUID and date, and the file behind the OP3 prefix', async () => {
    const xml = (await build([episode(7, 'g-7')], { op3: true })).xml
    const letto = await leggiFeedEsterno(xml, 'https://npub.nsite.run/feed.xml')
    if (letto.bloccato) throw new Error('feed locked')
    const input = inputDaVoceDelFeed(letto.episodi[0]!)
    expect(input?.guidOriginale).toBe('g-7')
    expect(input?.audio[0]?.url).toBe('https://blossom.example/7.mp3')
    expect(input?.publishedAt).toBe(1_800_000_007)
  })
})

describe('an imported episode without a GUID', () => {
  it('takes its audio address as the GUID', async () => {
    const xml = `<?xml version="1.0"?><rss><channel><title>S</title><description>d</description>
      <item><title>Old one</title><enclosure url="https://old.host/a.mp3" type="audio/mpeg" length="10"/></item>
      </channel></rss>`
    const letto = await leggiFeedEsterno(xml, 'https://old.host/feed.xml')
    if (letto.bloccato) throw new Error('feed locked')
    expect(letto.episodi[0]?.guid).toBe('https://old.host/a.mp3')
  })
})

describe('writing the show identity into the card', () => {
  it('adds the podcast:guid and keeps every other tag', async () => {
    const { schedaConGuid } = await import('../src/podcast/scheda.js')
    const conAltro: NostrEvent = { ...card, tags: [...card.tags, ['x-other', 'kept']] }
    const t = schedaConGuid(conAltro, '917393e3-1b1e-5cef-ace4-edaa54e1f810', 1_800_000_100)
    expect(t?.tags).toContainEqual(['i', 'podcast:guid:917393e3-1b1e-5cef-ace4-edaa54e1f810'])
    expect(t?.tags).toContainEqual(['x-other', 'kept'])
    expect(t?.tags.filter((x) => x[0] === 'title')).toEqual([['title', 'Show']])
  })

  it('never rewrites an identity already there', async () => {
    const { schedaConGuid } = await import('../src/podcast/scheda.js')
    const fissata: NostrEvent = {
      ...card,
      tags: [...card.tags, ['i', 'podcast:guid:aaaaaaaa-1b1e-5cef-ace4-edaa54e1f810']],
    }
    expect(schedaConGuid(fissata, 'other', 1)).toBeNull()
  })
})

describe('changing the feed address in the card', () => {
  it('sets, replaces and removes the address, never the identity', async () => {
    const { schedaModificata } = await import('../src/podcast/scheda.js')
    const conGuid: NostrEvent = {
      ...card,
      tags: [...card.tags, ['i', 'podcast:guid:aaaaaaaa-1b1e-5cef-ace4-edaa54e1f810']],
    }
    const t = schedaModificata(
      conGuid,
      { feedUrl: 'https://podcast.example.com/feed.xml', podcastGuid: 'other' },
      1,
    )
    expect(t.tags).toContainEqual(['feed', 'https://podcast.example.com/feed.xml'])
    expect(t.tags).toContainEqual(['i', 'podcast:guid:aaaaaaaa-1b1e-5cef-ace4-edaa54e1f810'])
    const signed = { ...conGuid, tags: t.tags }
    expect(schedaModificata(signed, { feedUrl: '' }, 2).tags.some((x) => x[0] === 'feed')).toBe(
      false,
    )
  })
})

describe('the audio size saved in the episode', () => {
  it('is written after the MIME type, read back, and used by the feed', async () => {
    const { podcastEpisodeDefinition } = await import('../src/kinds/definitions/podcast.js')
    const t = podcastEpisodeDefinition.build(
      {
        title: 'Sized',
        description: 'd',
        audio: [{ url: 'https://old.host/a.mp3', mime: 'audio/mpeg', size: 12345 }],
      },
      { pubkey: PK, now: 1_800_000_000 },
    )
    expect(t.tags).toContainEqual(['audio', 'https://old.host/a.mp3', 'audio/mpeg', '12345'])
    const e: NostrEvent = { ...t, id: 'e'.repeat(64), pubkey: PK, sig: '0'.repeat(128) }
    expect(podcastEpisodeDefinition.parse(e).audio[0]?.size).toBe(12345)
    const built = await build([e])
    expect(built.xml).toContain('length="12345"')
  })
})
