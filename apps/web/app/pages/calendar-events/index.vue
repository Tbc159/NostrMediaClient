<script setup lang="ts">
const { t } = useI18n()
useHead({ title: () => `${t('nav.calendarEvents')} · ${t('brand')}` })

const elenco = useEventiPropri([31922, 31923], { limite: 100 })

/** The starting instant, to order events with and without a time in the same list. */
function inizio(tags: string[][], kind: number): number {
  const grezzo = tags.find((t) => t[0] === 'start')?.[1]
  if (!grezzo) return 0
  if (kind === 31923) return Number.parseInt(grezzo, 10) || 0
  // The 31922 has no time: it is anchored to UTC midnight only to order it.
  return Math.floor(Date.parse(`${grezzo}T00:00:00Z`) / 1000) || 0
}

const adesso = Math.floor(Date.now() / 1000)

/**
 * Ordered by the event's date, not by the publication's.
 *
 * `useTimeline` orders by `created_at`, which for a calendar is the wrong
 * thing: what matters is when the event *happens*, not when it was written.
 */
const ordinati = computed(() =>
  [...elenco.eventi.value].sort((a, b) => inizio(a.tags, a.kind) - inizio(b.tags, b.kind)),
)

const futuri = computed(() => ordinati.value.filter((e) => inizio(e.tags, e.kind) >= adesso))
const passati = computed(() =>
  ordinati.value.filter((e) => inizio(e.tags, e.kind) < adesso).reverse(),
)
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('nav.calendarEvents') }}</h1>
        <p class="mt-1 text-[var(--testo-tenue)]">{{ t('calendar.lead') }}</p>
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
        <BaseButton to="/calendar-events/new" variant="primario">
          {{ t('calendar.newEvent') }}
        </BaseButton>
      </div>
    </div>

    <BaseAlert v-if="elenco.errore.value" tono="pericolo">{{ elenco.errore.value }}</BaseAlert>

    <ClientOnly>
      <SenzaIdentita v-if="elenco.senzaIdentita.value" :cosa="t('calendar.what')" />

      <div v-else-if="elenco.caricamento.value && !ordinati.length" class="flex flex-col gap-3">
        <div
          v-for="n in 2"
          :key="n"
          class="superficie h-28 animate-pulse rounded-[var(--raggio)] border"
        />
      </div>

      <BaseCard v-else-if="!ordinati.length">
        <div class="flex flex-col items-center gap-3 py-6 text-center">
          <p class="text-[var(--testo-tenue)]">
            {{ t('calendar.none') }}
          </p>
          <BaseButton to="/calendar-events/new" variant="primario">
            {{ t('calendar.composeOne') }}
          </BaseButton>
        </div>
      </BaseCard>

      <template v-else>
        <section v-if="futuri.length" class="flex flex-col gap-3">
          <h2 class="text-sm font-semibold text-[var(--testo-tenue)]">
            {{ t('calendar.upcoming') }}
          </h2>
          <EventKindRenderer v-for="e in futuri" :key="e.id" :evento="e" />
        </section>

        <section v-if="passati.length" class="flex flex-col gap-3">
          <h2 class="text-sm font-semibold text-[var(--testo-tenue)]">{{ t('calendar.past') }}</h2>
          <EventKindRenderer v-for="e in passati" :key="e.id" :evento="e" />
        </section>
      </template>
    </ClientOnly>

    <div class="grid gap-4 sm:grid-cols-2">
      <BaseCard :title="t('calendar.dateKindTitle')" :subtitle="t('calendar.dateKindSub')">
        <p class="text-sm text-[var(--testo-tenue)]">{{ t('calendar.dateKindText') }}</p>
      </BaseCard>
      <BaseCard :title="t('calendar.timeKindTitle')" :subtitle="t('calendar.timeKindSub')">
        <p class="text-sm text-[var(--testo-tenue)]">{{ t('calendar.timeKindText') }}</p>
      </BaseCard>
    </div>
  </div>
</template>
