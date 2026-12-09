import { readFileSync } from 'node:fs'

import { decode } from 'nostr-tools/nip19'
import { describe, expect, it } from 'vitest'

import { absoluteUrl, buildPodcastFeed, latestPerGuid, rfc822 } from '../src/feed/build.js'
import { riassumiFeedPodcast } from '../src/feed/index.js'
import type { NostrEvent } from '../src/kinds/types.js'
import {
  base36FromHex,
  buildRootManifest,
  hexFromBase36,
  normalizeNsitePath,
  nsiteAggregateHash,
  nsiteFiles,
  nsiteGatewayUrl,
  nsiteHashFor,
} from '../src/nsite/index.js'
import { sha256Hex } from '../src/utils/hash.js'

interface Fixture {
  pubkey: string
  card: NostrEvent
  profile: NostrEvent
  episodes: NostrEvent[]
  feedUrl: string
  lengths: Record<string, number | null>
}

const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/podcast-events.json', import.meta.url), 'utf8'),
) as Fixture

/*
 * Produced by the media-manager's own `rss_builder.build_feed` on the same
 * events, with `feed_service`'s selection, then with the differences this
 * builder makes on purpose applied: no relays comment, our generator, English
 * comments. Any other byte that differs is a divergence between the feed the
 * service serves and the one the client publishes — except inside the
 * episodes' `nevent` links, whose TLV fields the two encoders write in a
 * different order: those are compared decoded.
 */
const EXPECTED = readFileSync(
  new URL('./fixtures/feed-built-expected.xml', import.meta.url),
  'utf8',
)

const build = (over: Partial<Parameters<typeof buildPodcastFeed>[0]> = {}) =>
  buildPodcastFeed({
    card: fixture.card,
    profile: fixture.profile,
    episodes: fixture.episodes,
    pubkey: fixture.pubkey,
    feedUrl: fixture.feedUrl,
    lang: 'it',
    enclosureLengths: new Map(Object.entries(fixture.lengths)),
    ...over,
  })

describe('buildPodcastFeed', () => {
  it('gives byte for byte the feed the media-manager service builds from the same events', async () => {
    const built = await build()
    const NEVENT = /nevent1[0-9a-z]+/g
    expect(built.xml.replace(NEVENT, 'nevent')).toBe(EXPECTED.replace(NEVENT, 'nevent'))
    const decoded = (xml: string) => [...xml.matchAll(NEVENT)].map((m) => decode(m[0]).data)
    expect(decoded(built.xml)).toEqual(decoded(EXPECTED))
    expect(built.skipped).toBe(1)
    expect(built.duplicates).toBe(1)
    expect(built.truncated).toBe(0)
  })

  it('is deterministic: the same events in another order give the same bytes', async () => {
    const a = await build()
    const b = await build({ episodes: [...fixture.episodes].reverse() })
    expect(await sha256Hex(b.xml)).toBe(await sha256Hex(a.xml))
  })

  it('reads back through the summary the feed card already uses', async () => {
    const summary = riassumiFeedPodcast((await build()).xml)
    expect(summary.titolo).toBe('Brevi articoli & test')
    expect(summary.podcastGuid).toBe('2977094a-c6b7-5d6c-9886-e3337ff33d87')
    expect(summary.episodi.map((e) => e.id)).toEqual([
      '0000000000000000000000000000000000000000000000000000000000000005',
      '0000000000000000000000000000000000000000000000000000000000000003',
      'anchor-guid-1',
    ])
    expect(summary.problemi.some((p) => p.includes('saltati'))).toBe(true)
  })

  it('computes the podcast:guid from the published URL when the card pins none', async () => {
    const card = { ...fixture.card, tags: fixture.card.tags.filter((t) => t[0] !== 'i') }
    const a = await build({ card, feedUrl: 'https://npub1x.nsite.run/feed.xml' })
    const b = await build({ card, feedUrl: 'https://podcast.example.com/feed.xml' })
    expect(a.podcastGuid).not.toBe(b.podcastGuid)
  })

  it('declares the stable address as self and new-feed-url, keeping the guid of the published URL', async () => {
    const card = {
      ...fixture.card,
      tags: [...fixture.card.tags, ['feed', 'https://podcast.example.com/feed.xml']],
    }
    const { xml, podcastGuid } = await build({ card })
    expect(xml).toContain('<atom:link href="https://podcast.example.com/feed.xml" rel="self"')
    expect(xml).toContain(
      '<itunes:new-feed-url>https://podcast.example.com/feed.xml</itunes:new-feed-url>',
    )
    expect(podcastGuid).toBe('2977094a-c6b7-5d6c-9886-e3337ff33d87')
  })

  it('cuts the oldest by publication date, never by signing date', async () => {
    const built = await build({ maxEpisodes: 2 })
    expect(built.truncated).toBe(1)
    expect(built.xml).not.toContain('anchor-guid-1')
    expect(built.xml).toContain('<!-- truncated: 1 oldest episodes past the limit -->')
  })

  it('ignores episodes signed by another key', async () => {
    const stranger = { ...fixture.episodes[2]!, id: 'ee'.repeat(32), pubkey: 'cd'.repeat(32) }
    const built = await build({ episodes: [...fixture.episodes, stranger] })
    expect(built.xml).not.toContain('ee'.repeat(32))
  })

  it('uses the Markdown renderer for content:encoded when given one', async () => {
    const withBody = fixture.episodes.map((e) =>
      e.id.endsWith('3') ? { ...e, content: '**hi**' } : e,
    )
    const { xml } = await build({ episodes: withBody, markdownToHtml: (md) => `<p>${md}</p>` })
    expect(xml).toContain('<content:encoded><![CDATA[<p>**hi**</p>]]></content:encoded>')
  })
})

describe('feed helpers', () => {
  it('writes RFC 822 dates with English names in UTC', () => {
    expect(rfc822(0)).toBe('Thu, 01 Jan 1970 00:00:00 +0000')
  })

  it('completes scheme-less hosts and refuses other schemes', () => {
    expect(absoluteUrl('tbc159.github.io/x')).toBe('https://tbc159.github.io/x')
    expect(absoluteUrl('https://a.b/c')).toBe('https://a.b/c')
    expect(absoluteUrl('mailto:me@a.b')).toBeNull()
    expect(absoluteUrl('just text')).toBeNull()
  })

  it('keeps the newest version per GUID, whole', () => {
    const { episodes, duplicates } = latestPerGuid(fixture.episodes)
    expect(duplicates).toBe(1)
    expect(episodes.find((e) => e.id.endsWith('1'))).toBeUndefined()
  })
})

describe('NIP-5A manifest', () => {
  const H1 = '1'.repeat(64)
  const H2 = '2'.repeat(64)

  it('computes the aggregate hash as the spec does, whatever the tag order', async () => {
    const files = [
      {
        path: '/index.html',
        sha256: '186ea5fd14e88fd1ac49351759e7ab906fa94892002b60bf7f5a428f28ca1c99',
      },
      {
        path: '/favicon.ico',
        sha256: 'fedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321',
      },
    ]
    const expected = await sha256Hex(
      [
        '186ea5fd14e88fd1ac49351759e7ab906fa94892002b60bf7f5a428f28ca1c99 /index.html\n',
        'fedcba0987654321fedcba0987654321fedcba0987654321fedcba0987654321 /favicon.ico\n',
      ]
        .sort()
        .join(''),
    )
    expect(await nsiteAggregateHash(files)).toBe(expected)
    expect(await nsiteAggregateHash([...files].reverse())).toBe(expected)
  })

  it('replaces our path and keeps everything else of the previous manifest', async () => {
    const previous = {
      tags: [
        ['path', '/index.html', H1],
        ['path', '/feed.xml', H1],
        ['title', 'My site'],
        ['server', 'https://blossom.a'],
        ['x', '0'.repeat(64), 'aggregate'],
      ],
    }
    const m = await buildRootManifest({
      previous,
      files: [{ path: '/feed.xml', sha256: H2 }],
      servers: ['https://blossom.b/'],
      now: 1,
    })
    expect(m.kind).toBe(15128)
    expect(nsiteFiles(m)).toEqual([
      { path: '/index.html', sha256: H1 },
      { path: '/feed.xml', sha256: H2 },
    ])
    expect(m.tags).toContainEqual(['title', 'My site'])
    expect(m.tags.filter((t) => t[0] === 'server')).toEqual([
      ['server', 'https://blossom.a'],
      ['server', 'https://blossom.b'],
    ])
    const x = m.tags.filter((t) => t[0] === 'x')
    expect(x).toEqual([['x', await nsiteAggregateHash(nsiteFiles(m)), 'aggregate']])
  })

  it('resolves request paths as a gateway does', () => {
    const m = {
      tags: [
        ['path', '/index.html', H1],
        ['path', '/show/feed.xml', H2],
      ],
    }
    expect(nsiteHashFor(m, '/')).toBe(H1)
    expect(nsiteHashFor(m, '/show/feed.xml')).toBe(H2)
    expect(nsiteHashFor(m, '/missing.xml')).toBeNull()
  })

  it('accepts only absolute paths that end with a file name', () => {
    expect(normalizeNsitePath(' /my-show/feed.xml ')).toBe('/my-show/feed.xml')
    expect(() => normalizeNsitePath('feed.xml')).toThrow()
    expect(() => normalizeNsitePath('/feed')).toThrow()
    expect(() => normalizeNsitePath('/a/../feed.xml')).toThrow()
  })

  it('builds the canonical root-site URL on a gateway', () => {
    const url = nsiteGatewayUrl('https://nsite.run', 'ab'.repeat(32), '/feed.xml')
    expect(url).toMatch(/^https:\/\/npub1[0-9a-z]{58}\.nsite\.run\/feed\.xml$/)
  })

  it('round-trips 32-byte values through 50-character base36 labels', () => {
    for (const hex of ['00'.repeat(32), 'ff'.repeat(32), 'ab'.repeat(32)]) {
      const label = base36FromHex(hex)
      expect(label).toHaveLength(50)
      expect(hexFromBase36(label)).toBe(hex)
    }
  })
})
