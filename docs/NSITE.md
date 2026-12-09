# The podcast feed on nsite (NIP-5A)

Branch `feature/nsite-feed`, started from `feature/migrazione-podcast`. A
trial: the media-manager's feed stays as it is, this one is published next to
it.

## Why

A podcast feed is a URL that apps re-read by themselves, and that URL _is_ the
podcast for Apple, Spotify and Podcast Index. Until now the feed was built by
the media-manager on request, so it depended on that service being up and
reachable at a name we control.

[NIP-5A](https://github.com/nostr-protocol/nips/blob/master/5A.md) describes
static sites made of Blossom blobs: a signed manifest (kind 15128 for a key's
root site) maps paths to sha256 hashes, and any gateway serves them at
`https://<npub>.<gateway>/<path>`, checking each blob against its hash. If the
client builds the feed and publishes it there:

- the feed's **content** no longer depends on any single server: any NIP-5A
  gateway serves the same signed bytes;
- no backend is needed to build it.

What NIP-5A does **not** remove is the name in the URL. The gateway's domain is
still in it, and moving away from it is a feed move like any other. Hence the
two options offered to the creator:

| Option        | URL given to apps                      | Cost                                    | Tied to               |
| ------------- | -------------------------------------- | --------------------------------------- | --------------------- |
| A. gateway    | `https://<npub>.nsite.run/feed.xml`    | none                                    | that gateway's domain |
| B. own domain | `https://podcast.example.com/feed.xml` | a reverse proxy on the creator's server | the creator's domain  |

With B the gateway becomes replaceable without telling any app: the proxy can
point at another gateway serving the same manifest. The choice has to be made
**before** the feed is submitted anywhere.

## What the client does

`MediaFeedNsite` (profile page, under the RSS feed card), with
`useNsiteFeed`:

1. **Prepare** reads the key's card (10154), profile (0), every episode (54,
   paged per relay with `requestAllPages`) and current root manifest (15128);
   reads each enclosure's size with a `HEAD`; builds the feed with
   `buildPodcastFeed`; compares its sha256 with what the manifest serves at
   the chosen path. Nothing is signed.
2. **Upload and sign** puts the XML on the Blossom servers (primary + mirrors),
   checks the hash the server returns, re-reads the manifest, and signs a new
   15128 that changes only that path — every other path and tag of the
   key's site is kept. It goes to the write relays and to the gateway's relay
   (`NUXT_PUBLIC_NSITE_RELAY`).
3. **Check** does what a gateway does: manifest from the relays, blob from each
   declared Blossom server, hash compared, feed summarised with the same
   checks as the RSS card. The gateway itself cannot be read from the browser:
   its responses carry no CORS headers.

`buildPodcastFeed` (`packages/nostr-core/src/feed/build.ts`) is a port of the
media-manager's `rss_builder.py` and of its selection in `feed_service.py`. The
test `nsite-feed.test.ts` compares its output with the service's own output on
the same events (`fixtures/feed-built-expected.xml`). The deliberate
differences: no `<!-- relays -->` comment (a static file has to be
deterministic), our generator name, English comments.

## nsite.run, as read from its source and probed

- Root sites (`npub1….nsite.run`) and named sites (`<pubkeyB36><d>.nsite.run`).
  No custom domains: the name is parsed from the leftmost label.
- The manifest is looked for on its own relay (`wss://nsite.run`, which takes
  kinds 15128, 35128, 10002, 10063 and 5) and on the author's outbox relays,
  found through kind 10002 on `purplepag.es`, `user.kindpag.es`,
  `relay.damus.io` and `relay.nostr.band`.
- Blobs: its own Blossom first, then the manifest's `server` tags; the hash is
  verified.
- Content type comes from the file extension.
- Non-HTML files are served on a cold cache too (no loading page): 6–9 s on
  the first request, measured on other people's sites.
- `Cache-Control: public, max-age=3600` for non-HTML files: a republished feed
  can take up to an hour to appear.
- It calls itself a reference implementation meant to bootstrap the protocol,
  not the gateway everyone should depend on — one more reason to prefer
  option B for a podcast that matters.

## Open points

- **`podcast:guid`**: when the card does not pin one, it is computed from the
  URL the feed is published at — with option A, the gateway's. Pin it in the
  card before the first submission.
- **Enclosure sizes**: read with a `HEAD` from the browser; servers without
  CORS give `length="0"`.
- **Static means manual**: after every new episode the feed has to be prepared
  and signed again. Doing it right after publishing an episode is the obvious
  next step, once the trial is judged.
- **The stable-address check** (`useIndirizzoStabile`) was written for the
  media-manager's feed. Whether it accepts a reverse proxy in front of an nsite
  is one of the things to try.
