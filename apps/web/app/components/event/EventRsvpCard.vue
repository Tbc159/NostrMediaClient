<script setup lang="ts">
import type { NostrEvent, RsvpParsed } from '@nmc/nostr-core'
const { t } = useI18n()

/** Kind 31925 — the answer to an invitation. */
const props = defineProps<{ evento: NostrEvent; dati: RsvpParsed }>()

const risposte: Record<
  RsvpParsed['status'],
  { testo: string; tono: 'successo' | 'avviso' | 'neutro' }
> = {
  accepted: { testo: 'rsvp.accepted', tono: 'successo' },
  declined: { testo: 'rsvp.declined', tono: 'neutro' },
  tentative: { testo: 'rsvp.tentative', tono: 'avviso' },
}

const risposta = computed(() => risposte[props.dati.status])

/**
 * The RSVP points at a `<kind>:<pubkey>:<d>` coordinate, not at an id: the
 * final identifier is shown, which is the only part a human can read.
 */
const identificatoreEvento = computed(() => props.dati.eventAddress.split(':').slice(2).join(':'))
</script>

<template>
  <EventShell :evento="evento" :etichetta="t('kinds.31925')">
    <div class="flex flex-wrap items-center gap-2">
      <BaseBadge :tono="risposta.tono">{{ t(risposta.testo) }}</BaseBadge>
      <BaseBadge v-if="dati.freebusy">
        {{ dati.freebusy === 'busy' ? t('rsvp.busy') : t('rsvp.free') }}
      </BaseBadge>
    </div>

    <p class="mt-2 text-sm text-[var(--testo-tenue)]">
      {{ t('cards.toEvent') }}
      <code class="text-xs">{{ identificatoreEvento }}</code>
    </p>

    <p v-if="dati.note" class="mt-2 whitespace-pre-wrap text-sm">{{ dati.note }}</p>
  </EventShell>
</template>
