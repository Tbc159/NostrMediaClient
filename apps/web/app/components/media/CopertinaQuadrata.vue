<script setup lang="ts">
import { copertinaConforme, uploadBlob, type MisureCopertina } from '@nmc/nostr-core'

/**
 * The «cover» field: a URL, with uploading and cropping built in.
 *
 * It is the same field for the podcast's card and for an episode's image,
 * because the rule is the same — square, 1400–3000 px — and so is the way of
 * getting it wrong. It always measures the current image (from somebody else's
 * URL too: `naturalWidth` does not require CORS) and says whether it is all
 * right, before publishing. «Upload» and «Crop» go through the cropper; what
 * is exported goes to Blossom and the URL ends up in the field.
 */

const props = withDefaults(
  defineProps<{
    modelValue: string
    label: string
    hint?: string
    required?: boolean
  }>(),
  { hint: undefined, required: false },
)
const emit = defineEmits<{
  (e: 'update:modelValue', v: string): void
  /** The current image's measurements, as soon as they are known; `null` when it cannot be measured. */
  (e: 'misure', m: MisureCopertina | null): void
}>()

const identita = useIdentity()
const config = useClientConfig()
const server = computed(() => config.value.blossomServers[0] ?? null)
const puoCaricare = computed(() => identita.puoFirmare && !!server.value)

const url = computed({
  get: () => props.modelValue,
  set: (v: string) => emit('update:modelValue', v),
})

// ── Measuring the current image ───────────────────────────────────────────
const misure = ref<MisureCopertina | null>(null)
const misurando = ref(false)

watch(
  url,
  (u) => {
    misure.value = null
    if (!u.trim()) {
      emit('misure', null)
      return
    }
    misurando.value = true
    const img = new Image()
    img.onload = () => {
      misure.value = { larghezza: img.naturalWidth, altezza: img.naturalHeight }
      misurando.value = false
      emit('misure', misure.value)
    }
    img.onerror = () => {
      misurando.value = false
      emit('misure', null)
    }
    img.src = u
  },
  { immediate: true },
)

const { t } = useI18n()
const conforme = computed(() => copertinaConforme(misure.value))
const giudizio = computed(() => {
  const m = misure.value
  if (!m) return null
  const size = `${m.larghezza}×${m.altezza}`
  if (conforme.value) return t('cover.ok', { size })
  if (m.larghezza !== m.altezza) return t('cover.notSquare', { size })
  if (m.larghezza < 1400) return t('cover.tooSmall', { size })
  return t('cover.tooBig', { size })
})

// ── Cropping and uploading ────────────────────────────────────────────────
const sorgenteRitaglio = ref<File | string | null>(null)
const inCorso = ref(false)
const errore = ref<string | null>(null)

function scegliFile(evento: Event): void {
  const target = evento.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file) return
  errore.value = null
  sorgenteRitaglio.value = file
}

function ritagliaCorrente(): void {
  if (!url.value.trim()) return
  errore.value = null
  sorgenteRitaglio.value = url.value.trim()
}

async function caricaRitagliata(blob: Blob): Promise<void> {
  const s = server.value
  if (!s || !identita.puoFirmare) return
  inCorso.value = true
  errore.value = null
  try {
    const descrittore = await uploadBlob(s, blob, {
      firma: (t) => identita.firma(t),
      pubkey: identita.pubkey ?? '',
      mime: 'image/jpeg',
      nome: 'copertina.jpg',
    })
    url.value = descrittore.url
    sorgenteRitaglio.value = null
  } catch (e) {
    errore.value = t('cover.failed', { why: e instanceof Error ? e.message : String(e) })
  } finally {
    inCorso.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <BaseField v-slot="{ id, describedBy }" :label="label" :hint="hint" :required="required">
      <div class="flex flex-wrap items-center gap-2">
        <div class="min-w-64 flex-1">
          <BaseInput
            :id="id"
            v-model="url"
            placeholder="https://…/cover.jpg"
            :described-by="describedBy"
          />
        </div>
        <label
          class="superficie inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold"
          :class="!puoCaricare || inCorso ? 'opacity-50' : ''"
        >
          {{ inCorso ? t('image.uploading') : t('image.uploadFile') }}
          <input
            type="file"
            accept="image/*"
            class="sr-only"
            :disabled="!puoCaricare || inCorso"
            @change="scegliFile"
          />
        </label>
        <BaseButton
          v-if="url.trim() && !conforme"
          size="sm"
          :disabled="!puoCaricare || inCorso"
          @click="ritagliaCorrente"
        >
          {{ t('cover.crop') }}
        </BaseButton>
      </div>

      <div v-if="url.trim()" class="mt-2 flex flex-wrap items-center gap-3">
        <img :src="url" alt="" class="h-24 w-24 rounded-xl border object-cover" />
        <p class="text-xs">
          <BaseBadge v-if="misurando">{{ t('cover.measuring') }}</BaseBadge>
          <BaseBadge v-else-if="giudizio" :tono="conforme ? 'successo' : 'avviso'">
            {{ giudizio }}
          </BaseBadge>
          <BaseBadge v-else tono="avviso">{{ t('cover.unreadable') }}</BaseBadge>
          <span v-if="giudizio && !conforme" class="mt-1 block text-[var(--testo-tenue)]">
            {{ t('cover.platforms') }}
          </span>
        </p>
      </div>
    </BaseField>

    <MediaRitaglioImmagine
      v-if="sorgenteRitaglio !== null"
      :sorgente="sorgenteRitaglio"
      @ritagliata="caricaRitagliata"
      @annulla="sorgenteRitaglio = null"
    />

    <BaseAlert v-if="errore" tono="pericolo">{{ errore }}</BaseAlert>
    <p v-if="!puoCaricare" class="text-xs text-[var(--testo-tenue)]">
      {{ t('cover.cannotUpload') }}
    </p>
  </div>
</template>
