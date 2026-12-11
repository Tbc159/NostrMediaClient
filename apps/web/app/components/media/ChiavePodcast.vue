<script setup lang="ts">
import { passwordStrength } from '@nmc/nostr-core'

import type { SceltaChiave } from '~/composables/useChiaveDedicata'
import { useProfiloProprio } from '~/stores/profiloProprio'

/**
 * Which key the podcast lives on: the first question of a new show.
 *
 * NIP-F4 makes a podcast a key, so the answer is not a detail to change later:
 * the card, the episodes and the feed's identity all hang on it. Asked once,
 * explicitly, before anything is published — on the import and on the profile
 * page when the key has no card yet.
 */

const props = defineProps<{
  /** The show's title, when the page already has one: the new key is named after it. */
  titolo?: string
  immagine?: string
  descrizione?: string
  /** Why this identity cannot take the podcast, when it cannot. */
  bloccoQuesta?: string | null
  /** Runs before the switch, with the personal key still active: e.g. copying the cover. */
  primaDelPassaggio?: () => Promise<{ immagine?: string } | void>
}>()

const scelta = defineModel<SceltaChiave | null>({ default: null })

const emit = defineEmits<{
  /** The dedicated key is active; `autore` is the personal key, the show's host. */
  creata: [dati: { pubkey: string; autore: string; titolo: string }]
}>()

const { t } = useI18n()
const identita = useIdentity()
const profilo = useProfiloProprio()
const chiave = useChiaveDedicata()

const nomeShow = ref(props.titolo ?? '')
watch(
  () => props.titolo,
  (t) => {
    if (t !== undefined) nomeShow.value = t
  },
)

const password = ref('')
const passwordConferma = ref('')
const errore = ref<string | null>(null)
const inCorso = ref(false)
const robustezza = computed(() => passwordStrength(password.value))
const coloreRobustezza = ['var(--pericolo)', 'var(--avviso)', 'var(--avviso)', 'var(--successo)']

// A choice that is no longer allowed is withdrawn rather than left standing.
watch(
  () => props.bloccoQuesta,
  (blocco) => {
    if (blocco && scelta.value === 'questa') scelta.value = null
  },
  { immediate: true },
)

const nomeIdentita = computed(() =>
  profilo.daProfilo && profilo.nome ? profilo.nome : `${identita.npub?.slice(0, 16)}…`,
)

function crea(): void {
  errore.value = null
  if (!nomeShow.value.trim()) {
    errore.value = t('podcastKey.errors.name')
    return
  }
  if (password.value !== passwordConferma.value) {
    errore.value = t('podcastKey.errors.mismatch')
    return
  }
  if (password.value.length < 8) {
    errore.value = t('podcastKey.errors.short')
    return
  }
  chiave.genera(password.value)
  password.value = ''
  passwordConferma.value = ''
}

const copiato = ref(false)
async function copiaNsec(): Promise<void> {
  if (!chiave.creata.value?.nsec) return
  try {
    await navigator.clipboard.writeText(chiave.creata.value.nsec)
    copiato.value = true
  } catch {
    errore.value = t('podcastKey.errors.copy')
  }
}

function scaricaBackup(): void {
  const file = chiave.backup(nomeShow.value)
  if (!file) return
  const url = URL.createObjectURL(new Blob([file.contenuto], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = file.nome
  a.click()
  URL.revokeObjectURL(url)
}

async function prosegui(): Promise<void> {
  errore.value = null
  inCorso.value = true
  try {
    const prima = (await props.primaDelPassaggio?.()) ?? {}
    const autore = identita.pubkey
    const pubkey = chiave.creata.value?.pubkey
    const fatto = await chiave.attiva({
      titolo: nomeShow.value,
      immagine: prima.immagine ?? props.immagine,
      descrizione: props.descrizione,
    })
    if (fatto && autore && pubkey) {
      emit('creata', { pubkey, autore, titolo: nomeShow.value.trim() })
    }
  } catch (e) {
    errore.value = e instanceof Error ? e.message : String(e)
  } finally {
    inCorso.value = false
  }
}

function annulla(): void {
  chiave.scarta()
  scelta.value = null
}

// The new key lives in this component's memory until it is active: leaving
// the page loses it, so the browser asks first.
const inSospeso = computed(() => !!chiave.creata.value && !chiave.completata.value)
function avvisaUscita(e: BeforeUnloadEvent): void {
  if (!inSospeso.value) return
  e.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', avvisaUscita))
onBeforeUnmount(() => window.removeEventListener('beforeunload', avvisaUscita))
onBeforeRouteLeave(() => {
  if (!inSospeso.value) return true
  return window.confirm(t('podcastKey.leaveConfirm'))
})
</script>

<template>
  <section class="flex flex-col gap-3">
    <h3 class="text-lg font-semibold">{{ t('podcastKey.title') }}</h3>
    <p class="text-sm text-[var(--testo-tenue)]">{{ t('podcastKey.explain') }}</p>

    <BaseAlert v-if="chiave.completata.value" tono="successo">
      {{ t('podcastKey.done', { name: nomeShow }) }}
    </BaseAlert>

    <fieldset v-else class="grid gap-3 sm:grid-cols-2">
      <legend class="sr-only">{{ t('podcastKey.title') }}</legend>
      <label
        class="opt"
        :class="[scelta === 'questa' && 'on', bloccoQuesta ? 'opacity-60' : 'cursor-pointer']"
      >
        <input
          v-model="scelta"
          type="radio"
          value="questa"
          class="mt-1"
          :disabled="!!bloccoQuesta || !!chiave.creata.value"
        />
        <span class="flex flex-col gap-1">
          <strong>{{ t('podcastKey.personal', { name: nomeIdentita }) }}</strong>
          <span class="text-sm text-[var(--testo-tenue)]">{{ t('podcastKey.personalHint') }}</span>
          <span v-if="bloccoQuesta" class="text-sm text-[var(--pericolo)]">{{ bloccoQuesta }}</span>
        </span>
      </label>
      <label class="opt cursor-pointer" :class="scelta === 'dedicata' && 'on'">
        <input v-model="scelta" type="radio" value="dedicata" class="mt-1" />
        <span class="flex flex-col gap-1">
          <strong>{{ t('podcastKey.dedicated') }}</strong>
          <span class="text-sm text-[var(--testo-tenue)]">{{ t('podcastKey.dedicatedHint') }}</span>
        </span>
      </label>
    </fieldset>

    <!-- ── Creating the dedicated key ── -->
    <template v-if="scelta === 'dedicata' && !chiave.completata.value">
      <form
        v-if="!chiave.creata.value"
        class="superficie flex flex-col gap-3 rounded-[var(--raggio)] border p-4"
        @submit.prevent="crea"
      >
        <BaseField
          v-if="titolo === undefined"
          v-slot="{ id }"
          :label="t('podcastKey.showName')"
          required
          :hint="t('podcastKey.showNameHint')"
        >
          <BaseInput :id="id" v-model="nomeShow" />
        </BaseField>
        <BaseField
          v-slot="{ id, describedBy }"
          :label="t('podcastKey.password')"
          :info="t('podcastKey.passwordInfo')"
          required
        >
          <BaseInput
            :id="id"
            v-model="password"
            type="password"
            autocomplete="new-password"
            :described-by="describedBy"
          />
        </BaseField>
        <div v-if="password" class="flex items-center gap-2 text-xs">
          <div class="h-1 w-24 overflow-hidden rounded-full bg-[var(--sfondo-alt)]">
            <div
              class="h-full transition-all"
              :style="{
                width: `${((robustezza.score + 1) / 4) * 100}%`,
                backgroundColor: coloreRobustezza[robustezza.score],
              }"
            />
          </div>
          <span :style="{ color: coloreRobustezza[robustezza.score] }">{{ robustezza.label }}</span>
        </div>
        <BaseField v-slot="{ id }" :label="t('podcastKey.repeat')" required>
          <BaseInput
            :id="id"
            v-model="passwordConferma"
            type="password"
            autocomplete="new-password"
          />
        </BaseField>
        <BaseButton type="submit" variant="primario" class="w-fit">
          {{ t('podcastKey.create') }}
        </BaseButton>
      </form>

      <div v-else class="superficie flex flex-col gap-3 rounded-[var(--raggio)] border p-4">
        <BaseAlert tono="pericolo">
          <strong>{{ t('podcastKey.secret.title') }}</strong>
          {{ t('podcastKey.secret.explain') }}
        </BaseAlert>
        <template v-if="chiave.creata.value.nsec">
          <code class="break-all rounded-xl bg-[var(--sfondo-alt)] p-3 text-xs">
            {{ chiave.creata.value.nsec }}
          </code>
          <div class="flex flex-wrap gap-2">
            <BaseButton size="sm" @click="copiaNsec">
              {{ copiato ? t('podcastKey.copied') : t('podcastKey.copy') }}
            </BaseButton>
            <BaseButton size="sm" @click="scaricaBackup">{{ t('podcastKey.backup') }}</BaseButton>
            <BaseButton size="sm" variant="fantasma" @click="chiave.nascondiNsec()">
              {{ t('podcastKey.hide') }}
            </BaseButton>
          </div>
        </template>
        <p v-else class="text-sm text-[var(--testo-tenue)]">
          {{ t('podcastKey.hidden') }}
          <button type="button" class="text-[var(--link)] underline" @click="scaricaBackup">
            {{ t('podcastKey.backup') }}
          </button>
        </p>
        <p class="text-xs text-[var(--testo-tenue)]">
          {{ t('podcastKey.publicKey') }}
          <code class="break-all">{{ chiave.creata.value.npub }}</code>
        </p>
        <label class="flex items-center gap-2">
          <input v-model="chiave.messaAlSicuro.value" type="checkbox" />
          {{ t('podcastKey.saved') }}
        </label>
        <p class="text-xs text-[var(--testo-tenue)]">{{ t('podcastKey.dontLeave') }}</p>
        <p class="text-sm text-[var(--testo-tenue)]">
          {{ t('podcastKey.personalSigns', { name: nomeIdentita }) }}
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <BaseButton
            variant="primario"
            :loading="inCorso"
            :disabled="!chiave.messaAlSicuro.value || !identita.puoFirmare"
            @click="prosegui"
          >
            {{ t('podcastKey.continue') }}
          </BaseButton>
          <BaseButton variant="fantasma" :disabled="inCorso" @click="annulla">
            {{ t('picker.cancel') }}
          </BaseButton>
        </div>
        <p v-if="chiave.fase.value" class="text-sm" aria-live="polite">{{ chiave.fase.value }}</p>
      </div>
    </template>

    <BaseAlert v-if="errore || chiave.errore.value" tono="pericolo">
      {{ errore ?? chiave.errore.value }}
    </BaseAlert>
  </section>
</template>

<style scoped>
.opt {
  display: flex;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--bordo);
  border-radius: var(--raggio);
  background: var(--superficie);
}
.opt.on {
  border-color: var(--accento-forte);
  box-shadow: 0 0 0 2px var(--accento-tenue);
}
</style>
