<script setup lang="ts">
import { getKindDefinition } from '@nmc/nostr-core'

useHead({ title: 'Profilo · NostrMediaClient' })

const identita = useIdentity()
const bozza = useEventDraft()
const esistente = useEventoEsistente()

const nome = ref('')
const nomeVisualizzato = ref('')
const descrizione = ref('')
const immagine = ref('')
const copertina = ref('')
const sito = ref('')
const nip05 = ref('')
const lud16 = ref('')
const bot = ref(false)

/** True when we started from an already published profile. */
const daPubblicato = ref(false)

/*
 * What in the published profile has no field here.
 *
 * Kind 0 is free-form JSON and the clients write what they like in it —
 * `pronouns`, `birthday`, extensions of their own. The profile is replaceable:
 * saving it from this page rewrites everything, and without setting those
 * fields aside they would vanish on the first save. They are not shown
 * editable because a value can be an object, not a line of text: they are
 * listed and republished as they were.
 */
const campiEstranei = ref<Record<string, unknown>>({})
const nomiCampiEstranei = computed(() => Object.keys(campiEstranei.value))

/** The profile's tags: kind 0 writes none, so everything that was there stays. */
const nomiDelFormProfilo = ['client']
const conservatiProfilo = useTagConservati(nomiDelFormProfilo)
const tagExtraProfilo = conservatiProfilo.tags

/**
 * The profile is **replaceable**: there is a single version per pubkey, and
 * republishing it replaces the previous one entirely.
 *
 * Hence the consequence that makes loading first compulsory: a field left
 * empty does not stay as it was, it **disappears**. Publishing a profile
 * composed from scratch would delete everything already there.
 */
async function carica(): Promise<void> {
  const trovato = await esistente.perCoordinata(0)
  if (!trovato) return

  const definizione = getKindDefinition(0)
  if (!definizione) return

  try {
    const dati = definizione.parse(trovato)
    nome.value = dati.name ?? ''
    nomeVisualizzato.value = dati.display_name ?? ''
    descrizione.value = dati.about ?? ''
    immagine.value = dati.picture ?? ''
    copertina.value = dati.banner ?? ''
    sito.value = dati.website ?? ''
    nip05.value = dati.nip05 ?? ''
    lud16.value = dati.lud16 ?? ''
    bot.value = dati.bot === true
    // Everything that has no field on this page: it is kept and rewritten
    // identical, without trying to interpret it.
    const noti = new Set([
      'name',
      'display_name',
      'about',
      'picture',
      'banner',
      'website',
      'nip05',
      'lud16',
      'lud06',
      'bot',
    ])
    campiEstranei.value = Object.fromEntries(
      Object.entries(dati as Record<string, unknown>).filter(([k]) => !noti.has(k)),
    )
    conservatiProfilo.fotografa(definizione, trovato, dati)
    daPubblicato.value = true
  } catch (e) {
    esistente.errore.value = `Il profilo pubblicato non è interpretabile: ${e instanceof Error ? e.message : String(e)}`
  }
}

onMounted(() => {
  if (identita.pubkey) void carica()
})
// Another identity, another profile: the switch between saved identities
// lands here too, not only a fresh login.
watch(
  () => identita.pubkey,
  (pubkey) => {
    if (!pubkey) return
    void carica()
  },
)

function componi(): void {
  const definizione = getKindDefinition(0)
  if (!definizione) {
    bozza.errore.value = 'Kind 0 non registrato.'
    return
  }

  // The empty fields are not written: the definition discards them, and a
  // field present but empty would be read as "set to nothing".
  bozza.costruisci(
    definizione,
    {
      // Other people's fields first: the ones below take precedence should a
      // client happen to have used the same name with a different value.
      ...campiEstranei.value,
      name: nome.value.trim() || undefined,
      display_name: nomeVisualizzato.value.trim() || undefined,
      about: descrizione.value.trim() || undefined,
      picture: immagine.value.trim() || undefined,
      banner: copertina.value.trim() || undefined,
      website: sito.value.trim() || undefined,
      nip05: nip05.value.trim() || undefined,
      lud16: lud16.value.trim() || undefined,
      bot: bot.value || undefined,
    },
    { aggiuntivi: tagExtraProfilo.value },
  )
}

const campi = [
  { modello: 'nome', label: 'Nome breve', hint: 'Senza spazi, come uno username.' },
  { modello: 'nomeVisualizzato', label: 'Nome visualizzato', hint: 'Come vuoi comparire.' },
  { modello: 'immagine', label: 'Immagine', hint: 'URL. Puoi caricarla dalla sezione media.' },
  { modello: 'copertina', label: 'Copertina', hint: 'URL dell’immagine di sfondo.' },
  { modello: 'sito', label: 'Sito', hint: '' },
  { modello: 'nip05', label: 'Identificatore NIP-05', hint: 'Nella forma nome@dominio.tld.' },
  { modello: 'lud16', label: 'Indirizzo Lightning', hint: 'Per ricevere zap.' },
] as const

const valori = { nome, nomeVisualizzato, immagine, copertina, sito, nip05, lud16 }
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold tracking-tight">Il tuo profilo</h1>
        <p class="mt-1 text-sm text-[var(--testo-tenue)]">Kind 0 — sostituibile.</p>
      </div>
      <BaseButton to="/all-posts" variant="fantasma">← Torna agli eventi</BaseButton>
    </div>

    <ClientOnly>
      <SenzaIdentita v-if="!identita.autenticato" cosa="il profilo" />

      <template v-else>
        <div
          v-if="esistente.caricamento.value"
          class="superficie h-16 animate-pulse rounded-xl border"
        />
        <BaseAlert v-if="esistente.errore.value" tono="avviso">
          {{ esistente.errore.value }}
        </BaseAlert>

        <BaseAlert tono="avviso">
          Il profilo sostituisce per intero la versione precedente: un campo lasciato vuoto
          <strong>non resta com’era, sparisce</strong>
          .
          <template v-if="!daPubblicato">
            Qui non è stato caricato nulla dai relay, quindi pubblicando ora sovrascriveresti un
            eventuale profilo esistente con questi soli campi.
          </template>
        </BaseAlert>

        <BaseAlert v-if="identita.motivoNonFirmabile" tono="avviso">
          {{ identita.motivoNonFirmabile }}
          <NuxtLink to="/settings" class="underline">Vai alle impostazioni</NuxtLink>
          .
        </BaseAlert>

        <BaseCard>
          <form class="flex flex-col gap-4" @submit.prevent="componi">
            <BaseField
              v-for="c in campi"
              :key="c.modello"
              v-slot="{ id, describedBy }"
              :label="c.label"
              :hint="c.hint || undefined"
            >
              <BaseInput :id="id" v-model="valori[c.modello].value" :described-by="describedBy" />
            </BaseField>

            <BaseField v-slot="{ id, describedBy }" label="Descrizione">
              <BaseTextarea :id="id" v-model="descrizione" :rows="4" :described-by="describedBy" />
            </BaseField>

            <label class="flex items-center gap-2 text-sm">
              <input v-model="bot" type="checkbox" />
              Dichiara che questo account è un bot
            </label>

            <EventTagAggiuntivi
              v-model="tagExtraProfilo"
              :nomi-del-form="nomiDelFormProfilo"
              :da-evento-esistente="daPubblicato"
            />

            <!--
              Other clients' JSON fields are not edited from here: a value can
              be an object, and a JSON editor in the middle of the profile
              would be an invitation to break it. We say that they are there
              and that they stay — which is what matters to know.
            -->
            <p v-if="nomiCampiEstranei.length" class="text-xs text-[var(--testo-tenue)]">
              Nel profilo pubblicato ci sono anche
              <template v-for="(c, i) in nomiCampiEstranei" :key="c">
                <template v-if="i > 0">,</template>
                <code>{{ c }}</code>
              </template>
              : campi scritti da un altro client, che questa pagina non mostra ma
              <strong>conserva</strong>
              così come sono.
            </p>

            <div class="flex flex-wrap gap-2">
              <BaseButton type="submit" variant="primario">Componi evento</BaseButton>
              <BaseButton
                v-if="bozza.template.value && !bozza.pubblicato.value"
                variant="primario"
                :loading="bozza.inCorso.value || bozza.invio.inCorso.value"
                :disabled="!identita.puoFirmare"
                @click="bozza.firmaEPubblica()"
              >
                {{ bozza.firmato.value ? 'Pubblica' : 'Firma e pubblica' }}
              </BaseButton>
              <BaseButton variant="fantasma" :loading="esistente.caricamento.value" @click="carica">
                Ricarica dai relay
              </BaseButton>
            </div>

            <PublishProgress :invio="bozza.invio" />

            <BaseAlert v-if="bozza.errore.value" tono="pericolo">
              {{ bozza.errore.value }}
            </BaseAlert>
          </form>
        </BaseCard>

        <BaseCard v-if="bozza.invio.esito.value" title="Esito della pubblicazione">
          <PublishResult :esito="bozza.invio.esito.value" />
        </BaseCard>

        <BaseCard v-if="bozza.template.value" title="Evento">
          <EventPreview :template="bozza.template.value" :firmato="bozza.firmato.value" />
        </BaseCard>
      </template>
    </ClientOnly>
  </div>
</template>
