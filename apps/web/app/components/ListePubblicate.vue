<script setup lang="ts">
import type { VoceRelay } from '@nmc/nostr-core'

import { useSincronizzazione, type QualeLista } from '~/stores/sincronizzazione'

/**
 * The key's public lists next to this device's endpoints: what was published,
 * whether it matches what is here, and the two ways of bringing them in step.
 *
 * Publishing takes two steps on purpose. The 10002 is read by every client the
 * user has, so the page first shows exactly what would go out — and what stays
 * here because nobody else could reach it — and only then signs.
 */

const { t } = useI18n()
const sinc = useSincronizzazione()
const identita = useIdentity()

const liste: QualeLista[] = ['relay', 'blossom']
const titolo = (q: QualeLista): string => t(`lists.title.${q}`)

const daConfermare = ref<QualeLista | null>(null)

const uso = (v: VoceRelay): string =>
  v.lettura && v.scrittura
    ? t('lists.readWrite')
    : v.lettura
      ? t('lists.readOnly')
      : t('lists.writeOnly')

const daPubblicare = computed(() => sinc.locali?.liste ?? { relay: [], blossom: [] })

/** What stays on this device, for one list: relays are ws(s)://, servers http(s)://. */
function restaQui(quale: QualeLista): string[] {
  const schema = quale === 'relay' ? /^wss?:/i : /^https?:/i
  return (sinc.locali?.esclusi ?? []).filter((u) => schema.test(u))
}

const vuota = (quale: QualeLista): boolean =>
  quale === 'relay'
    ? daPubblicare.value.relay.length === 0
    : daPubblicare.value.blossom.length === 0

async function conferma(quale: QualeLista): Promise<void> {
  if (await sinc.pubblica(quale)) daConfermare.value = null
}

function prendi(quale: QualeLista): void {
  daConfermare.value = null
  sinc.prendi(quale)
}
</script>

<template>
  <BaseCard :title="t('lists.cardTitle')" :subtitle="t('lists.cardSub')">
    <div class="flex flex-col gap-6 text-sm">
      <section v-for="q in liste" :key="q" class="flex flex-col gap-2">
        <p class="font-semibold">{{ titolo(q) }}</p>

        <p
          v-if="sinc.stato[q] === 'in-lettura' || sinc.stato[q] === 'da-leggere'"
          class="text-[var(--testo-tenue)]"
        >
          {{ t('lists.looking') }}
        </p>
        <p v-else-if="sinc.stato[q] === 'assente'">
          {{ t(`lists.missing.${q}`) }}
        </p>
        <p v-else-if="sinc.stato[q] === 'allineata'" class="flex flex-wrap items-center gap-2">
          <BaseBadge tono="successo">{{ t('lists.aligned') }}</BaseBadge>
          <span>{{ t('lists.sameAs', { date: sinc.firmataIl[q] ?? '' }) }}</span>
        </p>
        <template v-else>
          <p class="flex flex-wrap items-center gap-2">
            <BaseBadge tono="avviso">{{ t('lists.different') }}</BaseBadge>
            <span>{{ t(`lists.differentFrom.${q}`, { date: sinc.firmataIl[q] ?? '' }) }}</span>
          </p>
          <ul class="ml-4 list-disc font-mono text-xs">
            <template v-if="q === 'relay'">
              <li v-for="v in sinc.pubblicate.relay ?? []" :key="v.url">
                {{ v.url }} — {{ uso(v) }}
              </li>
            </template>
            <template v-else>
              <li v-for="u in sinc.pubblicate.blossom ?? []" :key="u">{{ u }}</li>
            </template>
          </ul>
        </template>

        <BaseAlert v-if="sinc.notizia[q]" tono="successo">{{ sinc.notizia[q] }}</BaseAlert>
        <BaseAlert v-if="sinc.errore[q]" tono="pericolo">{{ sinc.errore[q] }}</BaseAlert>

        <div
          v-if="(sinc.stato[q] === 'assente' || sinc.stato[q] === 'diversa') && daConfermare !== q"
          class="flex flex-wrap gap-2"
        >
          <BaseButton size="sm" @click="daConfermare = q">
            {{ t(`lists.publishHere.${q}`) }}
          </BaseButton>
          <BaseButton
            v-if="sinc.stato[q] === 'diversa'"
            size="sm"
            variant="fantasma"
            @click="prendi(q)"
          >
            {{ t('lists.usePublished') }}
          </BaseButton>
        </div>

        <div
          v-if="daConfermare === q"
          class="superficie flex flex-col gap-3 rounded-2xl border p-3"
        >
          <template v-if="!vuota(q)">
            <p>{{ t('lists.willPublish') }}</p>
            <ul class="ml-4 list-disc font-mono text-xs">
              <template v-if="q === 'relay'">
                <li v-for="v in daPubblicare.relay" :key="v.url">{{ v.url }} — {{ uso(v) }}</li>
              </template>
              <template v-else>
                <li v-for="(u, i) in daPubblicare.blossom" :key="u">
                  {{ u }} — {{ i === 0 ? t('lists.primary') : t('lists.mirror') }}
                </li>
              </template>
            </ul>
          </template>
          <p v-if="restaQui(q).length" class="text-[var(--testo-tenue)]">
            {{ t('lists.staysHere') }}
            <span class="font-mono text-xs">{{ restaQui(q).join(', ') }}</span>
          </p>
          <BaseAlert tono="avviso">
            {{ t(`lists.usedBy.${q}`) }}
          </BaseAlert>
          <BaseAlert v-if="vuota(q)" tono="pericolo">
            {{ t('lists.nothing') }}
          </BaseAlert>
          <BaseAlert v-else-if="!identita.puoFirmare" tono="avviso">
            {{ identita.motivoNonFirmabile }}
          </BaseAlert>
          <div class="flex flex-wrap gap-2">
            <BaseButton
              variant="primario"
              size="sm"
              :loading="sinc.inPubblicazione === q"
              :disabled="vuota(q) || !identita.puoFirmare"
              @click="conferma(q)"
            >
              {{ t('lists.confirm') }}
            </BaseButton>
            <BaseButton size="sm" variant="fantasma" @click="daConfermare = null">
              {{ t('picker.cancel') }}
            </BaseButton>
          </div>
        </div>
      </section>

      <PublishResult v-if="sinc.esitoPubblicazione" :esito="sinc.esitoPubblicazione" />

      <BaseButton
        size="sm"
        variant="fantasma"
        class="w-fit"
        :loading="sinc.stato.relay === 'in-lettura'"
        @click="sinc.leggi()"
      >
        {{ t('lists.reread') }}
      </BaseButton>
    </div>
  </BaseCard>
</template>
