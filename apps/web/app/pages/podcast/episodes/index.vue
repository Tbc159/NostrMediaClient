<script setup lang="ts">
/**
 * Podcast → Episodes: the drafts left half-finished, then the published
 * episodes and where their files are.
 */
useHead({ title: 'Podcast · NostrPad' })

const bozze = useBozzeEpisodio()

const quando = (secondi: number): string =>
  new Date(secondi * 1000).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex justify-end">
      <BaseButton to="/podcast/episodes/new" variant="primario">Nuovo episodio</BaseButton>
    </div>

    <ClientOnly>
      <BaseCard
        v-if="bozze.bozze.value.length"
        title="Bozze di episodio"
        subtitle="Lavoro lasciato a metà, salvato in questo browser. I file sono già su Blossom."
      >
        <ul class="flex flex-col gap-2">
          <li
            v-for="b in bozze.bozze.value"
            :key="b.id"
            class="superficie flex flex-wrap items-center gap-3 rounded-md border px-3 py-2 text-sm"
          >
            <span class="min-w-0 flex-1">
              <strong>{{ b.episodio.titolo || 'Senza titolo' }}</strong>
              <span class="block text-xs text-[var(--testo-tenue)]">
                {{ b.allegati.length }} file su Blossom · aggiornata {{ quando(b.aggiornataAlle) }}
                <template v-if="b.perChiave">· per {{ b.perChiave.slice(0, 16) }}…</template>
              </span>
            </span>
            <BaseButton size="sm" variant="primario" :to="`/podcast/episodes/new?bozza=${b.id}`">
              Riprendi
            </BaseButton>
            <BaseButton size="sm" variant="fantasma" @click="bozze.elimina(b.id)">
              Elimina
            </BaseButton>
          </li>
        </ul>
      </BaseCard>
    </ClientOnly>

    <ClientOnly>
      <MediaEpisodiPubblicati />
    </ClientOnly>
  </div>
</template>
