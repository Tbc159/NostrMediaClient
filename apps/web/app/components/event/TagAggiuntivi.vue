<script setup lang="ts">
import type { Tag } from '@nmc/nostr-core'
const { t } = useI18n()

/**
 * The event's tags that the form does not govern.
 *
 * Two roads lead here. The first: an event written by another client is
 * reopened, carrying tags we know nothing about — `lat`, `lon`, `place_id`,
 * the theme's colours. Throwing them away would be the worst possible
 * behaviour, because whoever edits the title does not expect to lose the
 * place. The second: you want to add a tag the client does not provide for,
 * `field-name: valueX`, without waiting for somebody to implement it.
 *
 * A Nostr tag is an array of strings, not a pair: `["c", "#f7f5ed",
 * "background"]` has two values and the second says what the first is for.
 * That is why every position has a field of its own — showing the first alone
 * would have the user edit half a datum.
 *
 * Nothing is interpreted here and nothing is judged: the names have no
 * catalogue of «known» and «unknown», because a catalogue would always be
 * behind what the clients invent. The only warning concerns the names the form
 * writes already, where two tags of the same name would make the event
 * ambiguous.
 */

const props = withDefaults(
  defineProps<{
    /** The names of the tags the form composes by itself, to warn on a collision. */
    nomiDelForm?: readonly string[]
    /** Which event they come from: it changes the introductory text alone. */
    daEventoEsistente?: boolean
  }>(),
  { nomiDelForm: () => [], daEventoEsistente: false },
)

const tags = defineModel<Tag[]>({ default: () => [] })

const aperto = ref(false)
const nuovoNome = ref('')
const nuovoValore = ref('')

/** Edits one position of a tag. The array is rewritten: Vue follows that better. */
function scrivi(riga: number, posizione: number, valore: string): void {
  const copia = tags.value.map((t) => [...t])
  const tag = copia[riga]
  if (!tag) return
  tag[posizione] = valore
  tags.value = copia
}

function aggiungiValore(riga: number): void {
  const copia = tags.value.map((t) => [...t])
  copia[riga]?.push('')
  tags.value = copia
}

function togliValore(riga: number, posizione: number): void {
  const copia = tags.value.map((t) => [...t])
  copia[riga]?.splice(posizione, 1)
  tags.value = copia
}

function togli(riga: number): void {
  tags.value = tags.value.filter((_, i) => i !== riga)
}

function aggiungi(): void {
  const nome = nuovoNome.value.trim()
  if (!nome) return
  tags.value = [...tags.value.map((t) => [...t]), [nome, nuovoValore.value.trim()]]
  nuovoNome.value = ''
  nuovoValore.value = ''
  aperto.value = true
}

/** The names the form writes already: a namesake here would make the event ambiguous. */
const inConflitto = computed(() =>
  [
    ...new Set(tags.value.map((t) => t[0] ?? '').filter((n) => props.nomiDelForm.includes(n))),
  ].sort(),
)

const conflitto = (nome: string | undefined): boolean => !!nome && props.nomiDelForm.includes(nome)
</script>

<template>
  <details
    class="superficie rounded-2xl border p-3"
    :open="aperto"
    @toggle="aperto = ($event.target as HTMLDetailsElement).open"
  >
    <summary class="cursor-pointer text-sm font-medium">
      Tag
      <span class="font-normal text-[var(--testo-tenue)]">
        <template v-if="tags.length">— {{ t('extraTags.count', { n: tags.length }) }}</template>
        <template v-else>— {{ t('extraTags.none') }}</template>
      </span>
    </summary>

    <div class="mt-3 flex flex-col gap-3">
      <p class="text-xs text-[var(--testo-tenue)]">
        <template v-if="daEventoEsistente">
          {{ t('extraTags.fromEvent') }}
        </template>
        <template v-else>
          {{ t('extraTags.free') }}
        </template>
      </p>

      <ul v-if="tags.length" class="flex flex-col gap-2">
        <li
          v-for="(tag, riga) in tags"
          :key="`${riga}-${tag[0]}`"
          class="flex flex-wrap items-center gap-2 rounded-xl border px-2 py-2"
        >
          <input
            class="superficie w-32 rounded-lg border px-2 py-1 font-mono text-xs"
            :value="tag[0]"
            :aria-label="t('extraTags.nameOf', { n: riga + 1 })"
            @input="scrivi(riga, 0, ($event.target as HTMLInputElement).value)"
          />
          <template v-for="(valore, posizione) in tag.slice(1)" :key="posizione">
            <span class="flex items-center gap-1">
              <input
                class="superficie min-w-40 rounded-lg border px-2 py-1 text-xs"
                :value="valore"
                :aria-label="t('extraTags.valueOf', { n: posizione + 1, tag: tag[0] ?? '' })"
                @input="scrivi(riga, posizione + 1, ($event.target as HTMLInputElement).value)"
              />
              <button
                v-if="tag.length > 2"
                type="button"
                class="text-xs text-[var(--testo-tenue)] underline"
                :aria-label="t('extraTags.removeValue', { n: posizione + 1, tag: tag[0] ?? '' })"
                @click="togliValore(riga, posizione + 1)"
              >
                ×
              </button>
            </span>
          </template>
          <button
            type="button"
            class="text-xs underline"
            :aria-label="t('extraTags.addValueTo', { tag: tag[0] ?? '' })"
            @click="aggiungiValore(riga)"
          >
            + {{ t('extraTags.value') }}
          </button>
          <BaseBadge v-if="conflitto(tag[0])" tono="avviso">
            {{ t('extraTags.alsoInForm') }}
          </BaseBadge>
          <button type="button" class="ml-auto text-xs underline" @click="togli(riga)">
            {{ t('extraTags.remove') }}
          </button>
        </li>
      </ul>

      <BaseAlert v-if="inConflitto.length" tono="avviso">
        {{ t('extraTags.conflict', { tags: inConflitto.join(', ') }) }}
      </BaseAlert>

      <div class="flex flex-wrap items-end gap-2">
        <label class="flex flex-col gap-1 text-xs">
          <span class="font-medium">{{ t('settings.clients.name') }}</span>
          <input
            v-model="nuovoNome"
            class="superficie w-32 rounded-lg border px-2 py-1 font-mono text-xs"
            placeholder="nome-campo"
            @keydown.enter.prevent="aggiungi"
          />
        </label>
        <label class="flex min-w-40 flex-1 flex-col gap-1 text-xs">
          <span class="font-medium">{{ t('extraTags.valueLabel') }}</span>
          <input
            v-model="nuovoValore"
            class="superficie w-full rounded-lg border px-2 py-1 text-xs"
            placeholder="valoreX"
            @keydown.enter.prevent="aggiungi"
          />
        </label>
        <BaseButton size="sm" :disabled="!nuovoNome.trim()" @click="aggiungi">
          {{ t('calendar.add') }}
        </BaseButton>
      </div>
    </div>
  </details>
</template>
