<script setup lang="ts">
import type { DestinatarioValore, Persona, TipoPodcast, Valore } from '@nmc/nostr-core'

/**
 * What the feed needs beyond NIP-F4: how it signs, how it orders, whom the
 * boosts go to, where to support the show, who makes it.
 *
 * NIP-F4 has no field for these; they sit in the 10154 as simple tags that the
 * feed's service turns back into `itunes:author`, `itunes:type`,
 * `podcast:value`, `podcast:funding` and `podcast:person`. One row per entry,
 * like the extra tags: a split or a list of people is a table, not a sentence.
 */

const autore = defineModel<string>('autore', { default: '' })
const tipo = defineModel<TipoPodcast>('tipo', { default: 'episodic' })
const valore = defineModel<Valore | undefined>('valore', { default: undefined })
const finanziamenti = defineModel<{ url: string; testo?: string }[]>('finanziamenti', {
  default: () => [],
})
const persone = defineModel<Persona[]>('persone', { default: () => [] })

defineProps<{
  /** The profile's name, offered when the author is empty. */
  nomeProfilo?: string | null
}>()

const { t } = useI18n()
const tipi = computed(() => [
  { value: 'episodic', label: t('feedDetails.episodic') },
  { value: 'serial', label: t('feedDetails.serial') },
])
const tipiDestinatario = computed(() => [
  { value: 'lnaddress', label: 'Lightning address' },
  { value: 'node', label: t('feedDetails.node') },
])
const ruoli = ['host', 'cohost', 'guest', 'producer', 'editor', 'composer', 'cover art designer']

// ── the split ────────────────────────────────────────────────────────────
const destinatari = computed(() => valore.value?.destinatari ?? [])
const totaleQuote = computed(() => destinatari.value.reduce((t, d) => t + d.quota, 0))

function scriviDestinatari(nuovi: DestinatarioValore[]): void {
  valore.value = nuovi.length
    ? {
        tipo: valore.value?.tipo ?? 'lightning',
        metodo: valore.value?.metodo ?? 'keysend',
        ...(valore.value?.suggerito ? { suggerito: valore.value.suggerito } : {}),
        destinatari: nuovi,
      }
    : undefined
}
function aggiornaDestinatario(i: number, campo: Partial<DestinatarioValore>): void {
  scriviDestinatari(destinatari.value.map((d, k) => (k === i ? { ...d, ...campo } : d)))
}
function aggiungiDestinatario(): void {
  scriviDestinatari([
    ...destinatari.value,
    {
      nome: '',
      tipo: 'lnaddress',
      indirizzo: '',
      quota: destinatari.value.length ? 1 : 100,
      fee: false,
    },
  ])
}
function togliDestinatario(i: number): void {
  scriviDestinatari(destinatari.value.filter((_, k) => k !== i))
}
const percentuale = (q: number): string =>
  totaleQuote.value ? `${Math.round((q / totaleQuote.value) * 100)}%` : ''

// ── funding and people ───────────────────────────────────────────────────
function aggiornaFinanziamento(i: number, campo: Partial<{ url: string; testo: string }>): void {
  finanziamenti.value = finanziamenti.value.map((f, k) => (k === i ? { ...f, ...campo } : f))
}
function aggiornaPersona(i: number, campo: Partial<Persona>): void {
  persone.value = persone.value.map((p, k) => (k === i ? { ...p, ...campo } : p))
}
const valoreInput = (e: Event): string => (e.target as HTMLInputElement).value
</script>

<template>
  <details class="superficie rounded-[var(--raggio)] border p-4">
    <summary class="cursor-pointer font-medium">{{ t('feedDetails.summary') }}</summary>
    <div class="mt-3 flex flex-col gap-4 text-sm">
      <div class="grid gap-3 sm:grid-cols-2">
        <BaseField
          v-slot="{ id, describedBy }"
          :label="t('feedDetails.author')"
          :info="t('feedDetails.authorInfo')"
        >
          <BaseInput
            :id="id"
            v-model="autore"
            :described-by="describedBy"
            :placeholder="nomeProfilo ?? ''"
          />
        </BaseField>
        <BaseField
          v-slot="{ id, describedBy }"
          :label="t('feedDetails.type')"
          :info="t('feedDetails.typeInfo')"
        >
          <BaseSelect :id="id" v-model="tipo" :options="tipi" :described-by="describedBy" />
        </BaseField>
      </div>

      <!-- ── value ── -->
      <div class="flex flex-col gap-2">
        <p class="font-medium">
          {{ t('feedDetails.value') }}
          <span class="font-normal text-[var(--testo-tenue)]">
            — {{ t('feedDetails.valueHint') }}
          </span>
        </p>
        <div
          v-for="(d, i) in destinatari"
          :key="i"
          class="superficie grid gap-2 rounded-xl border p-2 sm:grid-cols-[1fr_auto_2fr_5rem_auto]"
        >
          <input
            :value="d.nome"
            :aria-label="t('feedDetails.recipientName', { n: i + 1 })"
            :placeholder="t('feedDetails.name')"
            class="superficie rounded-xl border px-3 py-2"
            @input="aggiornaDestinatario(i, { nome: valoreInput($event) })"
          />
          <select
            :value="d.tipo"
            :aria-label="t('feedDetails.recipientType', { n: i + 1 })"
            class="superficie rounded-xl border px-3 py-2"
            @change="aggiornaDestinatario(i, { tipo: valoreInput($event) })"
          >
            <option v-for="o in tipiDestinatario" :key="o.value" :value="o.value">
              {{ o.label }}
            </option>
          </select>
          <input
            :value="d.indirizzo"
            :aria-label="t('feedDetails.recipientAddress', { n: i + 1 })"
            :placeholder="d.tipo === 'node' ? t('feedDetails.nodeKey') : 'name@wallet.com'"
            class="superficie rounded-xl border px-3 py-2 font-mono text-xs"
            @input="aggiornaDestinatario(i, { indirizzo: valoreInput($event) })"
          />
          <input
            :value="d.quota"
            type="number"
            min="1"
            step="1"
            :aria-label="t('feedDetails.recipientShare', { n: i + 1 })"
            class="superficie rounded-xl border px-3 py-2"
            @input="aggiornaDestinatario(i, { quota: Number(valoreInput($event)) })"
          />
          <span class="flex items-center gap-2 text-xs">
            {{ percentuale(d.quota) }}
            <button
              type="button"
              class="underline"
              :aria-label="t('feedDetails.removeNamed', { name: d.nome || '—' })"
              @click="togliDestinatario(i)"
            >
              {{ t('feedDetails.remove') }}
            </button>
          </span>
        </div>
        <p v-if="destinatari.length" class="text-xs text-[var(--testo-tenue)]">
          {{ t('feedDetails.shares', { n: totaleQuote }) }}
        </p>
        <BaseButton size="sm" class="w-fit" @click="aggiungiDestinatario">
          {{ t('feedDetails.addRecipient') }}
        </BaseButton>
      </div>

      <!-- ── funding ── -->
      <div class="flex flex-col gap-2">
        <p class="font-medium">{{ t('feedDetails.funding') }}</p>
        <div
          v-for="(f, i) in finanziamenti"
          :key="i"
          class="grid gap-2 sm:grid-cols-[2fr_1fr_auto]"
        >
          <input
            :value="f.url"
            :aria-label="t('feedDetails.fundingLink', { n: i + 1 })"
            placeholder="https://…"
            class="superficie rounded-xl border px-3 py-2"
            @input="aggiornaFinanziamento(i, { url: valoreInput($event) })"
          />
          <input
            :value="f.testo ?? ''"
            :aria-label="t('feedDetails.fundingText', { n: i + 1 })"
            :placeholder="t('feedDetails.supportUs')"
            class="superficie rounded-xl border px-3 py-2"
            @input="aggiornaFinanziamento(i, { testo: valoreInput($event) })"
          />
          <button
            type="button"
            class="text-xs underline"
            @click="finanziamenti = finanziamenti.filter((_, k) => k !== i)"
          >
            {{ t('feedDetails.remove') }}
          </button>
        </div>
        <BaseButton
          size="sm"
          class="w-fit"
          @click="finanziamenti = [...finanziamenti, { url: '', testo: '' }]"
        >
          {{ t('feedDetails.addLink') }}
        </BaseButton>
      </div>

      <!-- ── people ── -->
      <div class="flex flex-col gap-2">
        <p class="font-medium">{{ t('feedDetails.people') }}</p>
        <div
          v-for="(p, i) in persone"
          :key="i"
          class="superficie grid gap-2 rounded-xl border p-2 sm:grid-cols-[1fr_auto_1fr_1fr_auto]"
        >
          <input
            :value="p.nome"
            :aria-label="t('feedDetails.personName', { n: i + 1 })"
            :placeholder="t('feedDetails.name')"
            class="superficie rounded-xl border px-3 py-2"
            @input="aggiornaPersona(i, { nome: valoreInput($event) })"
          />
          <select
            :value="p.ruolo ?? 'host'"
            :aria-label="t('feedDetails.personRole', { n: i + 1 })"
            class="superficie rounded-xl border px-3 py-2"
            @change="aggiornaPersona(i, { ruolo: valoreInput($event) })"
          >
            <option v-for="r in ruoli" :key="r" :value="r">{{ r }}</option>
          </select>
          <input
            :value="p.immagine ?? ''"
            :aria-label="t('feedDetails.personImage', { n: i + 1 })"
            :placeholder="t('feedDetails.imageUrl')"
            class="superficie rounded-xl border px-3 py-2"
            @input="aggiornaPersona(i, { immagine: valoreInput($event) })"
          />
          <input
            :value="p.link ?? ''"
            :aria-label="t('feedDetails.personLink', { n: i + 1 })"
            placeholder="Link"
            class="superficie rounded-xl border px-3 py-2"
            @input="aggiornaPersona(i, { link: valoreInput($event) })"
          />
          <button
            type="button"
            class="text-xs underline"
            @click="persone = persone.filter((_, k) => k !== i)"
          >
            {{ t('feedDetails.remove') }}
          </button>
        </div>
        <BaseButton
          size="sm"
          class="w-fit"
          @click="persone = [...persone, { nome: '', ruolo: 'host' }]"
        >
          {{ t('feedDetails.addPerson') }}
        </BaseButton>
      </div>
    </div>
  </details>
</template>
