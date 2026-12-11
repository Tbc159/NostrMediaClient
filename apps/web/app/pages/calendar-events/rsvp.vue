<script setup lang="ts">
import { getKindDefinition, newCalendarIdentifier } from '@nmc/nostr-core'

const identita = useIdentity()
const bozza = useEventDraft()
const esistente = useEventoEsistente()
const rotta = useRoute()

/** True when an answer already given is being changed. */
const modifica = ref(false)

const { t } = useI18n()
useHead({
  title: () => `${modifica.value ? t('rsvp.change') : t('rsvp.answer')} · ${t('brand')}`,
})

const identificatore = ref(newCalendarIdentifier())
/** The coordinate of the event being answered: `<kind>:<pubkey>:<d>`. */
const coordinata = ref('')
const stato = ref<'accepted' | 'declined' | 'tentative'>('accepted')
const disponibilita = ref<'busy' | 'free'>('busy')
const nota = ref('')

const risposte = computed(() => [
  { id: 'accepted' as const, testo: t('rsvp.accepted') },
  { id: 'tentative' as const, testo: t('rsvp.tentative') },
  { id: 'declined' as const, testo: t('rsvp.declined') },
])

const coordinataValida = computed(() => /^\d+:[0-9a-f]{64}:.*$/i.test(coordinata.value.trim()))

/** The answer's tags that this form does not write, kept to the letter. */
const nomiDelForm = ['d', 'a', 'e', 'status', 'fb', 'p', 'client']
const conservati = useTagConservati(nomiDelForm)
const tagExtra = conservati.tags

onMounted(async () => {
  const d = rotta.query.d
  const a = rotta.query.a
  // Arriving from a calendar event we receive the coordinate to answer.
  if (typeof a === 'string' && a) coordinata.value = a
  if (typeof d === 'string' && d) await riapri(d)
})

async function riapri(d: string): Promise<void> {
  const trovato = await esistente.perCoordinata(31925, d)
  if (!trovato) return

  const definizione = getKindDefinition(31925)
  if (!definizione) return

  try {
    const dati = definizione.parse(trovato)
    modifica.value = true
    // The identifier stays as it was: it is what makes this a replacement of
    // the previous answer instead of a second answer to the same event, which
    // would leave the organiser with two contradictory RSVPs.
    identificatore.value = dati.identifier
    coordinata.value = dati.eventAddress
    stato.value = dati.status
    disponibilita.value = dati.freebusy ?? 'busy'
    nota.value = dati.note
    conservati.fotografa(definizione, trovato, {
      identifier: dati.identifier,
      eventAddress: dati.eventAddress,
      status: dati.status,
      ...(dati.freebusy ? { freebusy: dati.freebusy } : {}),
      ...(dati.note ? { note: dati.note } : {}),
    })
  } catch (e) {
    esistente.errore.value = t('rsvp.unreadable', {
      reason: e instanceof Error ? e.message : String(e),
    })
  }
}

function componi(): void {
  const definizione = getKindDefinition(31925)
  if (!definizione) {
    bozza.errore.value = t('calendar.noKind', { kind: 31925 })
    return
  }

  bozza.costruisci(
    definizione,
    {
      identifier: identificatore.value,
      eventAddress: coordinata.value.trim(),
      status: stato.value,
      // Availability on a refusal makes no sense and the definition discards
      // it: it is not even sent.
      ...(stato.value === 'declined' ? {} : { freebusy: disponibilita.value }),
      ...(nota.value.trim() ? { note: nota.value.trim() } : {}),
      // The organiser is to be notified: it is the pubkey inside the coordinate.
      ...(coordinataValida.value ? { organizer: coordinata.value.split(':')[1] } : {}),
    },
    { aggiuntivi: tagExtra.value },
  )
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">
          {{ modifica ? t('rsvp.change') : t('rsvp.answer') }}
        </h1>
        <p class="mt-1 text-[var(--testo-tenue)]">{{ t('rsvp.lead') }}</p>
      </div>
      <BaseButton to="/calendar-events" variant="fantasma">← {{ t('common.back') }}</BaseButton>
    </div>

    <ClientOnly>
      <div
        v-if="esistente.caricamento.value"
        class="superficie h-16 animate-pulse rounded-[var(--raggio)] border"
      />
      <BaseAlert v-if="esistente.errore.value" tono="pericolo">
        {{ esistente.errore.value }}
      </BaseAlert>

      <BaseAlert v-if="modifica" tono="info">
        {{ t('rsvp.replaces') }}
      </BaseAlert>

      <BaseAlert v-if="identita.motivoNonFirmabile" tono="avviso">
        {{ identita.motivoNonFirmabile }}
        <NuxtLink to="/settings" class="underline">{{ t('common.goToSettings') }}</NuxtLink>
      </BaseAlert>
    </ClientOnly>

    <BaseCard>
      <form class="flex flex-col gap-4" @submit.prevent="componi">
        <BaseField
          v-slot="{ id, describedBy }"
          :label="t('rsvp.event')"
          required
          :info="t('rsvp.eventInfo')"
        >
          <BaseInput
            :id="id"
            v-model="coordinata"
            placeholder="31923:…:riunione"
            :described-by="describedBy"
          />
        </BaseField>

        <fieldset class="flex flex-col gap-2">
          <legend class="mb-1 text-sm font-semibold">{{ t('rsvp.yourAnswer') }}</legend>
          <label
            v-for="r in risposte"
            :key="r.id"
            class="superficie flex cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] p-3"
            :class="stato === r.id ? 'border-[var(--accento)] bg-[var(--accento-tenue)]' : ''"
          >
            <input v-model="stato" type="radio" :value="r.id" />
            <span class="text-sm">{{ r.testo }}</span>
          </label>
        </fieldset>

        <fieldset v-if="stato !== 'declined'" class="flex flex-col gap-2">
          <legend class="mb-1 text-sm font-semibold">{{ t('rsvp.availability') }}</legend>
          <div class="flex gap-4 text-sm">
            <label class="flex items-center gap-2">
              <input v-model="disponibilita" type="radio" value="busy" />
              {{ t('rsvp.busy') }}
            </label>
            <label class="flex items-center gap-2">
              <input v-model="disponibilita" type="radio" value="free" />
              {{ t('rsvp.free') }}
            </label>
          </div>
        </fieldset>

        <BaseField v-slot="{ id, describedBy }" :label="t('rsvp.note')">
          <BaseTextarea :id="id" v-model="nota" :rows="2" :described-by="describedBy" />
        </BaseField>

        <EventTagAggiuntivi
          v-model="tagExtra"
          :nomi-del-form="nomiDelForm"
          :da-evento-esistente="modifica"
        />

        <div class="flex flex-wrap gap-2">
          <BaseButton type="submit" variant="primario" :disabled="!coordinataValida">
            {{ t('compose.compose') }}
          </BaseButton>
          <ClientOnly>
            <BaseButton
              v-if="bozza.template.value && !bozza.pubblicato.value"
              variant="primario"
              :loading="bozza.inCorso.value || bozza.invio.inCorso.value"
              :disabled="!identita.puoFirmare"
              @click="bozza.firmaEPubblica()"
            >
              {{ bozza.firmato.value ? t('compose.publish') : t('compose.signAndPublish') }}
            </BaseButton>
          </ClientOnly>
        </div>

        <PublishProgress :invio="bozza.invio" />

        <BaseAlert v-if="bozza.errore.value" tono="pericolo">{{ bozza.errore.value }}</BaseAlert>
      </form>
    </BaseCard>

    <BaseCard v-if="bozza.invio.esito.value" :title="t('compose.result')">
      <PublishResult :esito="bozza.invio.esito.value" />
    </BaseCard>

    <BaseCard v-if="bozza.template.value" :title="t('compose.event')">
      <EventPreview :template="bozza.template.value" :firmato="bozza.firmato.value" />
    </BaseCard>

    <BaseAlert tono="info">{{ t('rsvp.coordinate') }}</BaseAlert>
  </div>
</template>
