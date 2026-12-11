<script setup lang="ts">
import type { NostrEvent } from '@nmc/nostr-core'

const { t } = useI18n()
useHead({ title: () => `${t('nav.media')} · ${t('brand')}` })

/**
 * Kinds 20, 21, 22, 1063 and 54 together: they are different ways of
 * describing the same thing — a file on a server, referred to by an event —
 * and separating them into five lists would force the user to remember which
 * kind they had published with. The filters speak of what the files are, and
 * only the types the account really has appear.
 */
const elenco = useEventiPropri([20, 21, 22, 1063, 54], { limite: 100 })

type Tipo = 'image' | 'audio' | 'video' | 'file'
function tipoDi(e: NostrEvent): Tipo {
  if (e.kind === 20) return 'image'
  if (e.kind === 21 || e.kind === 22) return 'video'
  if (e.kind === 54) return 'audio'
  const mime = e.tags.find((x) => x[0] === 'm')?.[1] ?? ''
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime.startsWith('video/')) return 'video'
  return 'file'
}

const filtro = ref<Tipo | null>(null)
const presenti = computed(() => {
  const conti = new Map<Tipo, number>()
  for (const e of elenco.eventi.value) conti.set(tipoDi(e), (conti.get(tipoDi(e)) ?? 0) + 1)
  return (['image', 'audio', 'video', 'file'] as Tipo[]).filter((x) => conti.has(x))
})
const mostrati = computed(() =>
  filtro.value === null
    ? elenco.eventi.value
    : elenco.eventi.value.filter((e) => tipoDi(e) === filtro.value),
)
watch(presenti, (p) => {
  if (filtro.value && !p.includes(filtro.value)) filtro.value = null
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('nav.media') }}</h1>
        <p class="mt-1 text-[var(--testo-tenue)]">{{ t('media.lead') }}</p>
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
        <BaseButton to="/media/audio">
          <AppIcon name="wave" :size="18" />
          {{ t('audio.title') }}
          <BaseSoon />
        </BaseButton>
        <BaseButton to="/media/upload" variant="primario">{{ t('media.upload') }}</BaseButton>
      </div>
    </div>

    <BaseAlert v-if="elenco.errore.value" tono="pericolo">{{ elenco.errore.value }}</BaseAlert>

    <ClientOnly>
      <SenzaIdentita v-if="elenco.senzaIdentita.value" :cosa="t('media.what')" />

      <div
        v-else-if="elenco.caricamento.value && !elenco.eventi.value.length"
        class="flex flex-col gap-3"
      >
        <div
          v-for="n in 2"
          :key="n"
          class="superficie h-48 animate-pulse rounded-[var(--raggio)] border"
        />
      </div>

      <BaseCard v-else-if="!elenco.eventi.value.length">
        <div class="flex flex-col items-center gap-3 py-6 text-center">
          <p class="text-[var(--testo-tenue)]">{{ t('media.none') }}</p>
          <BaseButton to="/media/upload" variant="primario">{{ t('media.first') }}</BaseButton>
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
            {{ t('media.all') }}
          </button>
          <button
            v-for="p in presenti"
            :key="p"
            type="button"
            class="chip"
            :class="{ on: filtro === p }"
            :aria-pressed="filtro === p"
            @click="filtro = p"
          >
            {{ t(`media.types.${p}`) }}
          </button>
        </nav>
        <div class="flex flex-col gap-3">
          <EventKindRenderer v-for="e in mostrati" :key="e.id" :evento="e" />
        </div>
      </template>
    </ClientOnly>
  </div>
</template>
