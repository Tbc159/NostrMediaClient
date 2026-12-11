<script setup lang="ts">
import { publishableKinds } from '@nmc/nostr-core'

const { t } = useI18n()
useHead({ title: () => `${t('nav.allPosts')} · ${t('brand')}` })

/**
 * Everything this client can publish, in a single list.
 *
 * The set comes from the registry and not from a hand-written list:
 * registering a new kind makes it appear here without touching this page,
 * which is the point of the whole kind structure. The ephemerals stay out,
 * which NIP-01 tells relays not to keep — querying them would always give
 * nothing.
 */
const kinds = publishableKinds()
const LIMITE = 100

const elenco = useEventiPropri(kinds, { limite: LIMITE })

/** `null` means "all": it is a filter, not a forced choice. */
const filtro = ref<number | null>(null)

const conteggi = computed(() => {
  const mappa = new Map<number, number>()
  for (const e of elenco.eventi.value) mappa.set(e.kind, (mappa.get(e.kind) ?? 0) + 1)
  return [...mappa.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])
})

const mostrati = computed(() =>
  filtro.value === null
    ? elenco.eventi.value
    : elenco.eventi.value.filter((e) => e.kind === filtro.value),
)

/*
 * The filter works on what has been read already, without going back to the
 * relays: every event is there, and a second query would add waiting in order
 * to show a subset of data that are on the page already.
 */
watch(
  () => elenco.eventi.value,
  () => {
    if (filtro.value !== null && !conteggi.value.some(([k]) => k === filtro.value)) {
      filtro.value = null
    }
  },
)
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('nav.allPosts') }}</h1>
        <p class="mt-1 text-[var(--testo-tenue)]">{{ t('allPosts.lead') }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <BaseButton
          size="sm"
          variant="fantasma"
          :loading="elenco.caricamento.value"
          @click="elenco.carica()"
        >
          {{ t('common.refresh') }}
        </BaseButton>
        <BaseButton to="/short-posts" variant="primario">{{ t('allPosts.write') }}</BaseButton>
      </div>
    </div>

    <BaseAlert v-if="elenco.errore.value" tono="pericolo">{{ elenco.errore.value }}</BaseAlert>

    <ClientOnly>
      <SenzaIdentita v-if="elenco.senzaIdentita.value" :cosa="t('allPosts.what')" />

      <div
        v-else-if="elenco.caricamento.value && !elenco.eventi.value.length"
        class="flex flex-col gap-3"
      >
        <div
          v-for="n in 3"
          :key="n"
          class="superficie h-24 animate-pulse rounded-[var(--raggio)] border"
        />
      </div>

      <BaseCard v-else-if="!elenco.eventi.value.length">
        <div class="flex flex-col items-center gap-3 py-6 text-center">
          <p class="text-[var(--testo-tenue)]">
            {{ elenco.ultimaLettura.value ? t('allPosts.empty') : t('allPosts.reading') }}
          </p>
          <div class="flex flex-wrap justify-center gap-2">
            <BaseButton to="/short-posts" variant="primario">
              {{ t('allPosts.writeNote') }}
            </BaseButton>
            <BaseButton to="/media/upload">{{ t('allPosts.uploadMedia') }}</BaseButton>
            <BaseButton to="/settings">{{ t('allPosts.reviewRelays') }}</BaseButton>
          </div>
        </div>
      </BaseCard>

      <template v-else>
        <nav class="flex flex-wrap gap-2" :aria-label="t('allPosts.filter')">
          <button
            type="button"
            class="chip"
            :class="{ on: filtro === null }"
            :aria-pressed="filtro === null"
            @click="filtro = null"
          >
            {{ t('allPosts.all') }} ({{ elenco.eventi.value.length }})
          </button>
          <button
            v-for="[kind, quanti] in conteggi"
            :key="kind"
            type="button"
            class="chip"
            :class="{ on: filtro === kind }"
            :aria-pressed="filtro === kind"
            :title="`kind ${kind}${nipDelKind(kind) ? ` · ${nipDelKind(kind)}` : ''}`"
            @click="filtro = kind"
          >
            {{ etichettaKind(kind, t) }} ({{ quanti }})
          </button>
        </nav>

        <div class="flex flex-col gap-3">
          <EventKindRenderer v-for="e in mostrati" :key="e.id" :evento="e" />
        </div>

        <p class="text-center text-xs text-[var(--testo-tenue)]">
          {{
            t('allPosts.count', {
              events: elenco.eventi.value.length,
              relays: elenco.destinazioni.value.length,
              kinds: kinds.length,
            })
          }}
          <template v-if="elenco.eventi.value.length >= LIMITE">
            {{ t('allPosts.capped') }}
          </template>
        </p>
      </template>
    </ClientOnly>
  </div>
</template>
