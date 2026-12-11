<script setup lang="ts">
/**
 * Podcast → Episodes: the published episodes and where their files are, then
 * the drafts left half-finished in this browser.
 */
const { t } = useI18n()
useHead({ title: () => `${t('nav.podcast')} · ${t('brand')}` })

const bozze = useBozzeEpisodio()

const quando = (secondi: number): string =>
  new Date(secondi * 1000).toLocaleString(linguaDate(), { dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex justify-end">
      <BaseButton to="/podcast/episodes/new" variant="primario">
        {{ t('episodes.new') }}
      </BaseButton>
    </div>

    <ClientOnly>
      <MediaEpisodiPubblicati />
    </ClientOnly>

    <ClientOnly>
      <BaseCard
        v-if="bozze.bozze.value.length"
        :title="t('episodes.drafts')"
        :subtitle="t('episodes.draftsHint')"
      >
        <ul class="flex flex-col gap-2">
          <li
            v-for="b in bozze.bozze.value"
            :key="b.id"
            class="superficie flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2"
          >
            <span class="min-w-0 flex-1">
              <strong>{{ b.episodio.titolo || t('episodes.untitled') }}</strong>
              <span class="block text-sm text-[var(--testo-tenue)]">
                {{
                  t('episodes.draftLine', {
                    n: b.allegati.length,
                    when: quando(b.aggiornataAlle),
                  })
                }}
                <template v-if="b.perChiave">
                  · {{ t('episodes.forKey', { key: b.perChiave.slice(0, 16) }) }}
                </template>
              </span>
            </span>
            <BaseButton size="sm" variant="primario" :to="`/podcast/episodes/new?bozza=${b.id}`">
              {{ t('episodes.resume') }}
            </BaseButton>
            <BaseButton size="sm" variant="fantasma" @click="bozze.elimina(b.id)">
              {{ t('episodes.delete') }}
            </BaseButton>
          </li>
        </ul>
      </BaseCard>
    </ClientOnly>
  </div>
</template>
