<script setup lang="ts">
import type { NostrEvent, VideoParsed } from '@nmc/nostr-core'
const { t } = useI18n()

/** Kinds 21 and 22 — video (NIP-71). */
const props = defineProps<{ evento: NostrEvent; dati: VideoParsed }>()

/**
 * The variant to play.
 *
 * NIP-71 lists different resolutions of the same video: the first one the
 * browser can play is taken, not the first outright, otherwise an HLS at the
 * top of the list would leave an empty player on Firefox.
 */
const principale = computed(
  () =>
    props.dati.variants.find(
      (v) => (v.mime ?? '').startsWith('video/') && !v.mime?.includes('mpegURL'),
    ) ?? props.dati.variants[0],
)

const anteprima = computed(() => principale.value?.image?.[0] ?? principale.value?.thumb)

const durata = computed(() => {
  const s = principale.value?.duration
  if (s === undefined) return null
  const minuti = Math.floor(s / 60)
  const secondi = Math.round(s % 60)
  return `${minuti}:${String(secondi).padStart(2, '0')}`
})
</script>

<template>
  <EventShell
    :evento="evento"
    :etichetta="evento.kind === 22 ? t('cards.shortVideo') : t('cards.video')"
  >
    <h3 class="mb-2 text-base font-semibold">{{ dati.title }}</h3>

    <video
      v-if="principale"
      :src="principale.url"
      :poster="anteprima"
      controls
      preload="metadata"
      class="w-full rounded-lg border"
      :class="evento.kind === 22 ? 'mx-auto max-w-sm' : ''"
    />

    <p v-if="durata" class="mt-1 text-xs text-[var(--testo-tenue)]">Durata {{ durata }}</p>

    <p v-if="dati.content" class="mt-3 whitespace-pre-wrap break-words text-sm">
      {{ dati.content }}
    </p>

    <ul v-if="dati.hashtags.length" class="mt-3 flex flex-wrap gap-1.5">
      <li v-for="h in dati.hashtags" :key="h">
        <BaseBadge>#{{ h }}</BaseBadge>
      </li>
    </ul>
  </EventShell>
</template>
