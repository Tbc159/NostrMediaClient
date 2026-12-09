<script setup lang="ts">
/**
 * The podcast's feed as a static file on the key's NIP-5A root site.
 *
 * A trial next to the media-manager's feed, not a replacement yet: it lets the
 * creator publish the same feed where any NIP-5A gateway can serve it, and
 * shows the two ways to hand it to podcast apps — the gateway's own address,
 * or a name of their own in front of it. See docs/NSITE.md.
 */
const identity = useIdentity()
const nsite = useNsiteFeed()

const path = ref('/feed.xml')
const url = computed(() => nsite.url(path.value))
const host = computed(() => {
  try {
    return url.value ? new URL(url.value).host : null
  } catch {
    return null
  }
})
const copied = ref(false)

async function copy(): Promise<void> {
  if (!url.value) return
  await navigator.clipboard.writeText(url.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}

const nginx = computed(
  () => `server {
    server_name podcast.example.com;
    # listen 443 ssl; plus your certificate lines

    location = /feed.xml {
        proxy_pass https://${host.value ?? '<npub>.nsite.run'}${path.value};
        proxy_set_header Host ${host.value ?? '<npub>.nsite.run'};
        proxy_ssl_server_name on;
    }
}`,
)
const caddy = computed(
  () => `podcast.example.com {
    rewrite /feed.xml ${path.value}
    reverse_proxy https://${host.value ?? '<npub>.nsite.run'} {
        header_up Host {upstream_hostport}
    }
}`,
)
</script>

<template>
  <BaseCard
    title="RSS feed on nsite (NIP-5A) · trial"
    subtitle="The same feed, published by this client as a static file on your key's site: any NIP-5A gateway can serve it, no feed service needed."
  >
    <BaseAlert v-if="!identity.pubkey" tono="info">
      Sign in with the podcast’s key to publish its feed on nsite.
    </BaseAlert>

    <div v-else class="flex flex-col gap-4">
      <BaseAlert tono="info">
        The address you give to podcast apps
        <strong>is</strong>
        the podcast: changing it later is a move (
        <code>itunes:new-feed-url</code>
        , for weeks). Decide before submitting it anywhere — the gateway's address below, or a name
        of your own in front of it.
      </BaseAlert>

      <BaseField
        v-slot="{ id, describedBy }"
        label="Path on your site"
        hint="/feed.xml, or /<show-name>/feed.xml if this key's site hosts more than one feed."
      >
        <BaseInput :id="id" v-model="path" placeholder="/feed.xml" :described-by="describedBy" />
      </BaseField>

      <div v-if="url" class="flex flex-wrap items-center gap-2">
        <input
          readonly
          :value="url"
          aria-label="Feed address on the gateway"
          class="superficie min-w-0 flex-1 rounded-md border px-3 py-2 font-mono text-xs"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <BaseButton size="sm" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</BaseButton>
        <a :href="url" target="_blank" rel="noopener" class="text-sm underline">Open</a>
      </div>
      <BaseAlert v-else tono="avviso">
        No NIP-5A gateway is configured, or the path is not valid.
      </BaseAlert>

      <div class="flex flex-wrap gap-2">
        <BaseButton
          variant="primario"
          :loading="nsite.busy.value === 'preparing'"
          :disabled="!url || !!nsite.busy.value"
          @click="nsite.prepare(path)"
        >
          Prepare the feed
        </BaseButton>
        <BaseButton
          v-if="nsite.draft.value && !nsite.draft.value.upToDate"
          variant="primario"
          :loading="nsite.busy.value === 'publishing'"
          :disabled="!identity.puoFirmare || !!nsite.busy.value"
          @click="nsite.publish(path)"
        >
          Upload and sign the site
        </BaseButton>
        <BaseButton
          :loading="nsite.busy.value === 'checking'"
          :disabled="!!nsite.busy.value"
          @click="nsite.verify(path)"
        >
          Check what the gateway will serve
        </BaseButton>
      </div>

      <BaseAlert v-if="nsite.error.value" tono="pericolo">{{ nsite.error.value }}</BaseAlert>

      <template v-if="nsite.draft.value">
        <BaseAlert :tono="nsite.draft.value.upToDate ? 'successo' : 'info'">
          <strong>{{ nsite.draft.value.built.episodes.length }} episodes</strong>
          in the feed
          <template v-if="nsite.draft.value.built.skipped">
            · {{ nsite.draft.value.built.skipped }} without audio left out
          </template>
          <template v-if="nsite.draft.value.built.duplicates">
            · {{ nsite.draft.value.built.duplicates }} older versions dropped
          </template>
          <template v-if="nsite.draft.value.built.truncated">
            · {{ nsite.draft.value.built.truncated }} oldest past the limit
          </template>
          .
          <span class="mt-1 block">
            <template v-if="nsite.draft.value.upToDate">
              Your site already serves exactly this feed: nothing to sign.
            </template>
            <template v-else-if="nsite.draft.value.manifest">
              Your site exists and will keep its other files; only {{ path }} changes.
            </template>
            <template v-else>Your key has no site yet: this creates it.</template>
          </span>
          <span class="mt-1 block text-xs">
            podcast:guid {{ nsite.draft.value.built.podcastGuid }} · sha256
            {{ nsite.draft.value.sha256.slice(0, 16) }}…
          </span>
        </BaseAlert>
        <BaseAlert v-if="nsite.draft.value.unknownLengths" tono="avviso">
          {{ nsite.draft.value.unknownLengths }} audio files did not tell their size to the browser
          (their server sends no CORS headers): they go in with
          <code>length="0"</code>
          , which some apps reject.
        </BaseAlert>
        <details>
          <summary class="cursor-pointer text-sm">Show the XML</summary>
          <pre class="superficie mt-2 max-h-96 overflow-auto rounded-md border p-3 text-xs">{{
            nsite.draft.value.built.xml
          }}</pre>
        </details>
      </template>

      <p v-if="nsite.uploadedTo.value.length" class="text-xs text-[var(--testo-tenue)]">
        Feed file on: {{ nsite.uploadedTo.value.join(', ') }}. Manifest sent to:
        {{ nsite.destinations.value.join(', ') }}.
      </p>
      <PublishProgress :invio="nsite.publisher" />
      <PublishResult v-if="nsite.publisher.esito.value" :esito="nsite.publisher.esito.value" />

      <template v-if="nsite.check.value">
        <BaseAlert :tono="nsite.check.value.servers.some((s) => s.ok) ? 'successo' : 'pericolo'">
          Manifest of
          {{ new Date(nsite.check.value.manifest.created_at * 1000).toLocaleString() }} maps
          {{ path }} to {{ nsite.check.value.sha256.slice(0, 16) }}…
          <ul class="mt-1 list-disc pl-5 text-xs">
            <li v-for="s in nsite.check.value.servers" :key="s.server">
              {{ s.ok ? '✓' : '✗' }} {{ s.server }} — {{ s.detail }}
            </li>
          </ul>
        </BaseAlert>
        <template v-if="nsite.check.value.summary">
          <p class="text-sm">
            <strong>{{ nsite.check.value.summary.titolo }}</strong>
            — {{ nsite.check.value.summary.episodi.length }} episodes.
          </p>
          <ul
            v-if="nsite.check.value.summary.problemi.length"
            class="list-inside list-disc text-sm"
          >
            <li v-for="(p, i) in nsite.check.value.summary.problemi" :key="i">{{ p }}</li>
          </ul>
        </template>
        <p class="text-xs text-[var(--testo-tenue)]">
          The gateway caches files for up to an hour: a feed just republished can take that long to
          show up at its address.
        </p>
      </template>

      <details>
        <summary class="cursor-pointer text-sm font-medium">Use a domain of your own</summary>
        <div class="mt-2 flex flex-col gap-2 text-sm">
          <p>
            A gateway only recognises
            <code>&lt;npub&gt;.gateway</code>
            names, so a plain CNAME is not enough: a reverse proxy on your server has to ask the
            gateway with its name. Then
            <code>https://podcast.example.com/feed.xml</code>
            is yours for good, and the gateway behind it can be swapped without telling any app.
          </p>
          <p>nginx:</p>
          <pre class="superficie overflow-auto rounded-md border p-3 text-xs">{{ nginx }}</pre>
          <p>Caddy:</p>
          <pre class="superficie overflow-auto rounded-md border p-3 text-xs">{{ caddy }}</pre>
          <p class="text-xs text-[var(--testo-tenue)]">
            Proxy, never redirect: with a 301 the apps would store the gateway's address. Once it
            works, set it as the feed's stable address in the podcast card above, so the feed calls
            itself by that name.
          </p>
        </div>
      </details>
    </div>
  </BaseCard>
</template>
