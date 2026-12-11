import { npubEncode } from 'nostr-tools/nip19'

import type { NostrEvent } from '../kinds/types.js'
import { sha256Hex } from '../utils/hash.js'

/**
 * NIP-5A static sites ("nsites"): a signed manifest maps paths to Blossom
 * hashes, and any gateway can serve them.
 *
 * NostrPad uses it for one thing: publishing the podcast's RSS feed as a static
 * file. The feed's content is then independent of any single server — any
 * gateway that reads the manifest serves the same bytes, checked against the
 * signed hash — and the only name left in the URL is the one in front of it:
 * the gateway's, or the creator's own domain through a reverse proxy.
 *
 * Only the root site (kind 15128) is written here. A root site is one per key,
 * and NostrPad's recommended flow already gives each podcast a key of its own, so
 * the feed can live at `/feed.xml` with room for the show's page at `/`. Since
 * the same manifest may also carry a site published by another tool, every
 * path NostrPad does not own is kept as it is.
 */

export const NSITE_ROOT_KIND = 15128
export const NSITE_NAMED_KIND = 35128
export const NSITE_SNAPSHOT_KIND = 5128

/** A file in the manifest: an absolute path and the sha256 of its bytes. */
export interface NsiteFile {
  path: string
  sha256: string
}

const SHA256 = /^[0-9a-f]{64}$/

/**
 * Checks and normalises a manifest path.
 *
 * NIP-5A wants an absolute path that ends with a file name and an extension:
 * a gateway falls back to `index.html` only for directory requests, so
 * `/feed` would never resolve to a feed.
 */
export function normalizeNsitePath(raw: string): string {
  const path = raw.trim()
  if (!path.startsWith('/')) throw new Error(`An nsite path must be absolute: «${raw}».`)
  if (path.includes('//') || /(^|\/)\.\.?(\/|$)/.test(path)) {
    throw new Error(`An nsite path cannot contain empty or relative segments: «${raw}».`)
  }
  const last = path.slice(path.lastIndexOf('/') + 1)
  if (!/^[^/]+\.[A-Za-z0-9]+$/.test(last)) {
    throw new Error(`An nsite path must end with a file name and an extension: «${raw}».`)
  }
  return path
}

/** The `path` tags of a manifest, as files. Malformed tags are skipped. */
export function nsiteFiles(event: Pick<NostrEvent, 'tags'>): NsiteFile[] {
  return event.tags
    .filter(
      (t) =>
        t[0] === 'path' &&
        typeof t[1] === 'string' &&
        t[1].startsWith('/') &&
        SHA256.test(t[2] ?? ''),
    )
    .map((t) => ({ path: t[1] as string, sha256: t[2] as string }))
}

/**
 * The aggregate hash of a manifest: sha256 of the sorted `<hash> <path>\n`
 * lines, from the `path` tags alone. Two manifests serve the same site exactly
 * when their aggregate hashes match.
 */
export async function nsiteAggregateHash(files: readonly NsiteFile[]): Promise<string> {
  const lines = files.map((f) => `${f.sha256} ${f.path}\n`).sort()
  return sha256Hex(lines.join(''))
}

/** The hash a gateway would serve for a request path, with the `index.html` fallback. */
export function nsiteHashFor(event: Pick<NostrEvent, 'tags'>, requestPath: string): string | null {
  const path = requestPath.endsWith('/') ? `${requestPath}index.html` : requestPath
  return nsiteFiles(event).find((f) => f.path === path)?.sha256 ?? null
}

export interface RootManifestInput {
  /** The root manifest on the relays now, if any: whatever it carries that is not ours stays. */
  previous: Pick<NostrEvent, 'tags'> | null
  /** The files to add or replace. */
  files: readonly NsiteFile[]
  /** Blossom servers that hold the blobs: hints for gateways, merged with the previous ones. */
  servers: readonly string[]
  now: number
}

/**
 * Builds the kind 15128 template that adds or replaces `files` in the key's
 * root site.
 *
 * Every other tag of the previous manifest is kept — other paths, `title`,
 * `source`, `app` and whatever a tool newer than this one wrote — because the
 * root site belongs to the key, not to NostrPad. The aggregate `x` tag is the only
 * one recomputed: it describes the paths, and the paths changed.
 */
export async function buildRootManifest(input: RootManifestInput): Promise<{
  kind: number
  content: string
  tags: string[][]
  created_at: number
}> {
  const replaced = new Map<string, string>()
  for (const f of input.files) {
    const path = normalizeNsitePath(f.path)
    const sha256 = f.sha256.toLowerCase()
    if (!SHA256.test(sha256)) throw new Error(`Not a sha256 hash: «${f.sha256}».`)
    replaced.set(path, sha256)
  }

  const tags: string[][] = []
  const servers = new Set<string>()
  for (const t of input.previous?.tags ?? []) {
    if (t[0] === 'path' && replaced.has(t[1] ?? '')) continue
    if (t[0] === 'x' && t[2] === 'aggregate') continue
    if (t[0] === 'server') {
      if (t[1]) servers.add(t[1])
      continue
    }
    // A root site has no `d`: if a malformed previous version had one, the
    // relays would not treat the new one as its replacement anyway.
    if (t[0] === 'd') continue
    tags.push([...t])
  }
  for (const [path, sha256] of replaced) tags.push(['path', path, sha256])
  for (const s of input.servers) servers.add(s.replace(/\/+$/, ''))
  for (const s of servers) tags.push(['server', s])

  const aggregate = await nsiteAggregateHash(nsiteFiles({ tags }))
  tags.push(['x', aggregate, 'aggregate'])

  return { kind: NSITE_ROOT_KIND, content: '', tags, created_at: input.now }
}

/**
 * The public URL of a file of the key's root site on a gateway that uses the
 * canonical `<npub>.<host>` form.
 *
 * @param gateway the gateway's base URL, e.g. `https://nsite.run`
 */
export function nsiteGatewayUrl(gateway: string, pubkey: string, path: string): string {
  const base = new URL(gateway.includes('://') ? gateway : `https://${gateway}`)
  const npub = /^[0-9a-f]{64}$/i.test(pubkey) ? npubEncode(pubkey.toLowerCase()) : pubkey
  if (!npub.startsWith('npub1')) throw new Error(`Not a public key: «${pubkey}».`)
  const port = base.port ? `:${base.port}` : ''
  return `${base.protocol}//${npub}.${base.hostname}${port}${normalizeNsitePath(path)}`
}

const B36 = '0123456789abcdefghijklmnopqrstuvwxyz'

/**
 * A 32-byte hex value (pubkey or event id) in base36, lowercase, padded to 50
 * characters: the label NIP-5A uses for named sites and snapshots.
 */
export function base36FromHex(hex: string): string {
  if (!/^[0-9a-f]{64}$/i.test(hex)) throw new Error(`Not a 32-byte hex value: «${hex}».`)
  let n = BigInt(`0x${hex}`)
  let out = ''
  while (n > 0n) {
    out = B36[Number(n % 36n)] + out
    n /= 36n
  }
  return out.padStart(50, '0')
}

/** The inverse of {@link base36FromHex}. */
export function hexFromBase36(b36: string): string {
  if (!/^[0-9a-z]{50}$/.test(b36)) throw new Error(`Not a 50-character base36 label: «${b36}».`)
  let n = 0n
  for (const c of b36) n = n * 36n + BigInt(B36.indexOf(c))
  const hex = n.toString(16)
  if (hex.length > 64) throw new Error(`The label is out of range: «${b36}».`)
  return hex.padStart(64, '0')
}
