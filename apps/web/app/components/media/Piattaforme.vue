<script setup lang="ts">
import {
  PIATTAFORME,
  getKindDefinition,
  verificaPiattaforma,
  type MisureCopertina,
  type PodcastMetadataParsed,
  type SchedaPerPiattaforme,
} from '@nmc/nostr-core'

/**
 * Podcast → Distribution: the platforms chosen, and for each what is missing
 * for it to accept the feed.
 *
 * The checklist is computed against the real data — this key's 10154 card,
 * the measured cover, the episodes' formats — and every missing item has a
 * «Fix» that leads to its field. Where the show is listed already, the page
 * says how to move it with the old host's redirect instead of submitting it
 * again. The choice of platforms stays in this browser.
 */

const { t } = useI18n()
const identita = useIdentity()
const esistente = useEventoEsistente()
const episodi = useEventiPropri([54], { limite: 200 })
/*
 * The platforms the creator wants: only theirs are checked. The feed stays
 * public, and any app can read it anyway.
 */
const SCELTE = 'nostrpad:platforms'
const scelte = ref<string[]>(PIATTAFORME.map((p) => p.id))
onMounted(() => {
  try {
    const salvate = JSON.parse(localStorage.getItem(SCELTE) ?? 'null') as unknown
    if (Array.isArray(salvate)) scelte.value = salvate.filter((x) => typeof x === 'string')
  } catch {
    // A broken value: back to all of them.
  }
})
function alterna(id: string): void {
  scelte.value = scelte.value.includes(id)
    ? scelte.value.filter((x) => x !== id)
    : [...scelte.value, id]
  localStorage.setItem(SCELTE, JSON.stringify(scelte.value))
}

const scheda = ref<PodcastMetadataParsed | null>(null)
const copertina = ref<MisureCopertina | null>(null)
const caricamento = ref(false)
const cercata = ref(false)

async function carica(): Promise<void> {
  if (!identita.pubkey) return
  caricamento.value = true
  cercata.value = false
  scheda.value = null
  copertina.value = null
  try {
    const [trovato] = await Promise.all([
      esistente.perCoordinata(10154),
      episodi.eventi.value.length ? Promise.resolve() : episodi.carica(),
    ])
    const definizione = getKindDefinition(10154)
    if (trovato && definizione) {
      try {
        scheda.value = definizione.parse(trovato) as PodcastMetadataParsed
      } catch {
        scheda.value = null
      }
    }
    if (scheda.value?.image) copertina.value = await misura(scheda.value.image)
  } finally {
    caricamento.value = false
    cercata.value = true
  }
}

/** An image's measurements from its URL: `naturalWidth` does not require CORS. */
function misura(url: string): Promise<MisureCopertina | null> {
  return new Promise((risolvi) => {
    const img = new Image()
    img.onload = () => risolvi({ larghezza: img.naturalWidth, altezza: img.naturalHeight })
    img.onerror = () => risolvi(null)
    img.src = url
  })
}

/** The MIMEs of the published episodes' audio: the first `audio` tag of each kind 54. */
const mimeEpisodi = computed(() =>
  episodi.eventi.value
    .map((e) => e.tags.find((t) => t[0] === 'audio')?.[2])
    .filter((m): m is string => typeof m === 'string' && m !== ''),
)

const perPiattaforme = computed<SchedaPerPiattaforme>(() => ({
  ...(scheda.value?.description ? { description: scheda.value.description } : {}),
  ...(scheda.value?.image ? { image: scheda.value.image } : {}),
  categories: scheda.value?.categories ?? [],
  ...(scheda.value?.language ? { language: scheda.value.language } : {}),
  ...(scheda.value?.email ? { email: scheda.value.email } : {}),
  websites: scheda.value?.websites ?? [],
  mimeEpisodi: mimeEpisodi.value,
}))

const esiti = computed(() =>
  PIATTAFORME.filter((p) => scelte.value.includes(p.id)).map((p) => ({
    piattaforma: p,
    esito: verificaPiattaforma(p, perPiattaforme.value, copertina.value),
  })),
)

/** The address the apps get: the card's stable one, chosen in the Feed tab. */
const indirizzo = computed(() => scheda.value?.feedUrl ?? null)

onMounted(() => void carica())
watch(
  () => identita.pubkey,
  () => void carica(),
)

/** Where «Fix» leads for a requirement. */
function dove(requisito: string): string {
  return requisito === 'episodio-mp3' ? '/podcast/episodes' : `/podcast/show#fix-${requisito}`
}

/** A failed item in the interface's language. */
function perche(v: {
  requisito: string
  motivo?: string
  dati?: Record<string, string | number>
}): string {
  if (v.motivo === 'missing') return t(`platforms.missing.${v.requisito}`)
  if (v.motivo === 'cover-shape') {
    return t('platforms.why.cover-shape', {
      ...v.dati,
      shape: t(`platforms.shape.${String(v.dati?.shape ?? '')}`),
    })
  }
  return t(`platforms.why.${v.motivo ?? 'unknown'}`, v.dati ?? {})
}

/*
 * The platforms where the show already is.
 *
 * A show imported from another host keeps its listeners on those platforms
 * through the redirect: submitting it again would create a second show next to
 * the first. YouTube is the exception — it ingests the feed into videos, and
 * relinking it re-imports from a date you choose, so the date is proposed:
 * the newest episode that came with the import.
 */
const ultimoImportato = computed<number | null>(() => {
  let ultimo: number | null = null
  for (const e of episodi.eventi.value) {
    if (!e.tags.some((t) => t[0] === 'i' && t[1]?.startsWith('podcast:item:guid:'))) continue
    const data = Number(e.tags.find((t) => t[0] === 'published_at')?.[1])
    if (Number.isFinite(data) && (ultimo === null || data > ultimo)) ultimo = data
  }
  return ultimo
})
const dataYoutube = ref('')
watch(
  ultimoImportato,
  (ultimo) => {
    if (ultimo && !dataYoutube.value) {
      dataYoutube.value = new Date(ultimo * 1000).toISOString().slice(0, 10)
    }
  },
  { immediate: true },
)
const dataYoutubeLeggibile = computed(() =>
  dataYoutube.value
    ? new Date(`${dataYoutube.value}T00:00:00Z`).toLocaleDateString(linguaDate(), {
        dateStyle: 'long',
        timeZone: 'UTC',
      })
    : null,
)

/** A short label for a satisfied requirement. */
const nomeRequisito = (r: string): string => t(`platforms.req.${r}`)
</script>

<template>
  <div class="flex flex-col gap-6">
    <BaseAlert v-if="!identita.pubkey" tono="avviso">{{ t('platforms.needIdentity') }}</BaseAlert>

    <template v-else>
      <BaseAlert v-if="cercata && !scheda" tono="avviso">
        {{ t('platforms.noCard') }}
        <NuxtLink to="/podcast/show" class="underline">{{ t('podcast.tabs.show') }}</NuxtLink>
      </BaseAlert>
      <BaseAlert v-else-if="cercata && !indirizzo" tono="avviso">
        {{ t('platforms.chooseAddress') }}
        <BaseButton size="sm" class="ml-2" to="/podcast/feed">
          {{ t('podcast.tabs.feed') }}
        </BaseButton>
      </BaseAlert>
      <p v-else-if="indirizzo" class="text-sm text-[var(--testo-tenue)]">
        {{ t('platforms.address') }}
        <code class="break-all">{{ indirizzo }}</code>
      </p>

      <div class="flex flex-col gap-2">
        <p class="font-semibold">{{ t('platforms.where') }}</p>
        <div class="flex flex-wrap gap-2" role="group" :aria-label="t('platforms.where')">
          <button
            v-for="p in PIATTAFORME"
            :key="p.id"
            type="button"
            class="chip"
            :class="{ on: scelte.includes(p.id) }"
            :aria-pressed="scelte.includes(p.id)"
            @click="alterna(p.id)"
          >
            {{ p.nome }}
          </button>
        </div>
        <p class="text-sm text-[var(--testo-tenue)]">
          {{ t('platforms.whereHint') }}
          <BaseButton size="sm" variant="fantasma" :loading="caricamento" @click="carica">
            {{ t('platforms.refresh') }}
          </BaseButton>
        </p>
      </div>

      <ul class="grid gap-4 md:grid-cols-2">
        <li v-for="{ piattaforma, esito } in esiti" :key="piattaforma.id" class="plat">
          <div class="flex flex-wrap items-center gap-2">
            <strong class="text-lg">{{ piattaforma.nome }}</strong>
            <BaseBadge v-if="esito.urlShow" tono="accento">{{ t('platforms.listed') }}</BaseBadge>
            <BaseBadge v-else :tono="esito.pronta ? 'successo' : 'avviso'">
              {{
                esito.pronta
                  ? t('platforms.ready')
                  : t('platforms.toFix', { n: esito.voci.filter((v) => !v.ok).length })
              }}
            </BaseBadge>
          </div>

          <p class="text-sm text-[var(--testo-tenue)]">
            {{ t(`platforms.notes.${piattaforma.id}`) }}
          </p>

          <!-- Already there: the move goes through the old host's redirect. -->
          <div v-if="esito.urlShow" class="flex flex-col gap-2 text-sm">
            <template v-if="piattaforma.id === 'youtube'">
              <p>
                {{ t('platforms.youtube.move') }}
                <strong v-if="dataYoutubeLeggibile">
                  {{ t('platforms.youtube.after', { date: dataYoutubeLeggibile }) }}
                </strong>
                <template v-else>{{ t('platforms.youtube.afterLast') }}</template>
              </p>
              <BaseField v-slot="{ id }" :label="t('platforms.youtube.start')">
                <BaseDatePicker :id="id" v-model="dataYoutube" />
              </BaseField>
              <p class="text-[var(--testo-tenue)]">{{ t('platforms.youtube.guide') }}</p>
            </template>
            <template v-else>
              <p>{{ t('platforms.redirect.text') }}</p>
              <ol class="list-decimal pl-5">
                <li>{{ t('platforms.redirect.step1') }}</li>
                <li>{{ t('platforms.redirect.step2', { url: indirizzo ?? '…' }) }}</li>
                <li>{{ t('platforms.redirect.step3') }}</li>
              </ol>
            </template>
          </div>

          <ul class="flex flex-col gap-1 text-sm">
            <li
              v-for="v in esito.voci"
              :key="v.requisito"
              class="flex items-start gap-2"
              :class="v.ok ? 'text-[var(--testo-tenue)]' : ''"
            >
              <span
                aria-hidden="true"
                :class="v.ok ? 'text-[var(--successo)]' : 'text-[var(--avviso)]'"
              >
                {{ v.ok ? '✓' : '!' }}
              </span>
              <span class="flex-1">{{ v.ok ? nomeRequisito(v.requisito) : perche(v) }}</span>
              <BaseButton v-if="!v.ok" size="sm" :to="dove(v.requisito)">
                {{ t('platforms.fix') }}
              </BaseButton>
            </li>
          </ul>

          <p class="text-sm text-[var(--testo-tenue)]">
            <strong>{{ t('platforms.ownership') }}</strong>
            {{ t(`platforms.owner.${piattaforma.id}`) }}
          </p>

          <div class="mt-auto flex flex-wrap gap-2 pt-1">
            <BaseButton
              v-if="!esito.urlShow"
              size="sm"
              variant="primario"
              :disabled="!indirizzo"
              :to="indirizzo ? piattaforma.sottoponiSu : undefined"
              target="_blank"
            >
              {{ t('platforms.submit', { name: piattaforma.nome }) }}
            </BaseButton>
            <BaseButton v-else size="sm" :to="esito.urlShow" target="_blank">
              {{ t('platforms.openShow') }}
            </BaseButton>
          </div>
        </li>

        <li class="plat">
          <strong class="text-lg">{{ t('platforms.rss.title') }}</strong>
          <p class="text-sm text-[var(--testo-tenue)]">{{ t('platforms.rss.text') }}</p>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.plat {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 18px;
  border: 1px solid var(--bordo);
  border-radius: var(--raggio);
  background: var(--superficie);
  box-shadow: var(--ombra);
}
</style>
