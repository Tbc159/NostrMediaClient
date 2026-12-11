<script setup lang="ts">
import { checkBlossomServer, checkRelay, type BlossomCheck, type RelayCheck } from '@nmc/nostr-core'

const { t } = useI18n()
useHead({ title: () => `${t('nav.diagnostics')} · ${t('brand')}` })

type Stato = 'attesa' | 'incorso' | 'fatto'

interface RigaRelay {
  url: string
  ruoli: string[]
  stato: Stato
  esito?: RelayCheck
  errore?: string
}

interface RigaBlossom {
  url: string
  stato: Stato
  esito?: BlossomCheck
  errore?: string
}

const NIP_INTERESSANTI = [1, 9, 11, 17, 22, 23, 42, 50, 52, 65]

// The configuration can be invalid: in that case we show the error instead of
// blowing the page up.
const erroreConfig = ref<string | null>(null)
const relays = ref<RigaRelay[]>([])
const blossom = ref<RigaBlossom[]>([])
const draftRelayConfigurato = ref(true)
const inCorso = ref(false)

// The time of the last completed check. Without it, a page left open shows
// old results identical to fresh ones: whoever looks has no way of noticing
// that the server has been restarted or that .env has changed.
const ultimaVerifica = ref<Date | null>(null)

try {
  const config = useClientConfig().value
  draftRelayConfigurato.value = config.draftRelay !== null
  relays.value = [...relayRoles(config)].map(([url, ruoli]) => ({ url, ruoli, stato: 'attesa' }))
  blossom.value = config.blossomServers.map((url) => ({ url, stato: 'attesa' }))
} catch (err) {
  erroreConfig.value = err instanceof Error ? err.message : String(err)
}

async function esegui(): Promise<void> {
  if (inCorso.value) return
  inCorso.value = true

  // In sequence, not in parallel: many relays limit the connections per IP
  // and simultaneous probes produce false negatives.
  for (const riga of relays.value) {
    riga.stato = 'incorso'
    riga.errore = undefined
    try {
      riga.esito = await checkRelay(riga.url)
    } catch (err) {
      riga.errore = err instanceof Error ? err.message : String(err)
    }
    riga.stato = 'fatto'
  }

  for (const riga of blossom.value) {
    riga.stato = 'incorso'
    riga.errore = undefined
    try {
      riga.esito = await checkBlossomServer(riga.url)
    } catch (err) {
      riga.errore = err instanceof Error ? err.message : String(err)
    }
    riga.stato = 'fatto'
  }

  ultimaVerifica.value = new Date()
  inCorso.value = false
}

onMounted(() => {
  if (!erroreConfig.value) void esegui()
})

/** The roles come from the configuration in Italian: they are keys, translated here. */
const ruolo = (r: string): string => t(`diagnostics.roles.${r}`)

const raggiungibili = computed(
  () =>
    relays.value.filter((r) => r.esito?.probe.reachable).length +
    blossom.value.filter((b) => b.esito?.reachable).length,
)
const totali = computed(() => relays.value.length + blossom.value.length)

const orarioVerifica = computed(() =>
  ultimaVerifica.value
    ? ultimaVerifica.value.toLocaleTimeString(linguaDate(), {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null,
)

function nipDichiarati(esito: RelayCheck): string[] {
  const nips = esito.info?.supported_nips ?? []
  return NIP_INTERESSANTI.filter((n) => nips.includes(n)).map(
    (n) => `${n} ${t(`diagnostics.nips.${n}`)}`,
  )
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">{{ t('nav.diagnostics') }}</h1>
        <p class="mt-1 text-[var(--testo-tenue)]">{{ t('diagnostics.lead') }}</p>
      </div>
      <BaseButton v-if="!erroreConfig" variant="primario" :loading="inCorso" @click="esegui">
        {{ t('diagnostics.again') }}
      </BaseButton>
    </header>

    <BaseAlert v-if="erroreConfig" tono="pericolo" data-testid="errore-config">
      <p class="font-semibold">{{ t('diagnostics.invalidConfig') }}</p>
      <pre class="mt-2 overflow-x-auto text-xs whitespace-pre-wrap">{{ erroreConfig }}</pre>
    </BaseAlert>

    <template v-else>
      <p class="text-sm text-[var(--testo-tenue)]" data-testid="riepilogo">
        {{ t('diagnostics.summary', { ok: raggiungibili, total: totali }) }}
        <span v-if="orarioVerifica">
          · {{ t('diagnostics.checkedAt', { time: orarioVerifica }) }}
        </span>
      </p>

      <BaseCard :title="t('diagnostics.relays', { n: relays.length })">
        <ul class="flex flex-col gap-3">
          <li
            v-for="riga in relays"
            :key="riga.url"
            class="rounded-2xl border border-[var(--bordo)] p-4"
            data-testid="riga-relay"
          >
            <div class="flex flex-wrap items-baseline justify-between gap-2">
              <code class="text-sm font-semibold">{{ riga.url }}</code>
              <span class="text-xs text-[var(--testo-tenue)]">
                {{ riga.ruoli.map(ruolo).join(' · ') }}
              </span>
            </div>

            <p v-if="riga.stato !== 'fatto'" class="mt-2 text-sm text-[var(--testo-tenue)]">
              {{ riga.stato === 'incorso' ? t('diagnostics.checking') : t('diagnostics.waiting') }}
            </p>

            <template v-else-if="riga.esito">
              <p v-if="riga.esito.probe.reachable" class="mt-2 text-sm text-[var(--successo)]">
                ✓
                {{
                  t('diagnostics.answersIn', {
                    ms: riga.esito.probe.firstDataMs ?? riga.esito.probe.connectMs ?? '?',
                  })
                }}
              </p>
              <p v-else class="mt-2 text-sm text-[var(--pericolo)]">
                ✗ {{ riga.esito.probe.error ?? t('diagnostics.noData') }}
              </p>

              <ul class="mt-2 flex flex-col gap-1 text-xs text-[var(--testo-tenue)]">
                <li v-if="riga.esito.probe.retried" class="text-[var(--avviso)]">
                  ▲ {{ t('diagnostics.retried') }}
                </li>
                <li v-if="riga.esito.probe.authRequested" class="text-[var(--avviso)]">
                  ▲ {{ t('diagnostics.auth') }}
                </li>
                <li
                  v-if="riga.esito.info?.limitation?.payment_required"
                  class="text-[var(--avviso)]"
                >
                  ▲ {{ t('diagnostics.paid', { url: riga.esito.info.payments_url ?? '—' }) }}
                </li>
                <li
                  v-if="riga.esito.info?.limitation?.restricted_writes"
                  class="text-[var(--avviso)]"
                >
                  ▲ {{ t('diagnostics.restricted') }}
                </li>
                <li v-if="riga.esito.info?.name">
                  {{ t('diagnostics.name') }}: {{ riga.esito.info.name }}
                </li>
                <li v-if="riga.esito.info?.software">
                  software: {{ riga.esito.info.software.split('/').pop() }}
                  {{ riga.esito.info.version }}
                </li>
                <li v-if="riga.esito.info">
                  NIP: {{ nipDichiarati(riga.esito).join(', ') || '—' }}
                </li>
                <li v-if="riga.esito.infoError">
                  {{ t('diagnostics.nip11', { error: riga.esito.infoError }) }}
                </li>
              </ul>
            </template>

            <p v-else-if="riga.errore" class="mt-2 text-sm text-[var(--pericolo)]">
              ✗ {{ riga.errore }}
            </p>
          </li>
        </ul>

        <p v-if="!draftRelayConfigurato" class="mt-3 text-xs text-[var(--testo-tenue)]">
          {{ t('diagnostics.noDraftRelay') }}
        </p>
      </BaseCard>

      <BaseCard :title="t('lists.title.blossom')">
        <p v-if="blossom.length === 0" class="text-sm text-[var(--avviso)]">
          ▲ {{ t('diagnostics.noBlossom') }}
        </p>

        <ul v-else class="flex flex-col gap-3">
          <li
            v-for="riga in blossom"
            :key="riga.url"
            class="rounded-2xl border border-[var(--bordo)] p-4"
            data-testid="riga-blossom"
          >
            <code class="text-sm font-semibold">{{ riga.url }}</code>

            <p v-if="riga.stato !== 'fatto'" class="mt-2 text-sm text-[var(--testo-tenue)]">
              {{ riga.stato === 'incorso' ? t('diagnostics.checking') : t('diagnostics.waiting') }}
            </p>

            <template v-else-if="riga.esito">
              <p v-if="riga.esito.speaksBlossom" class="mt-2 text-sm text-[var(--successo)]">
                ✓ {{ t('diagnostics.speaksBlossom') }}
              </p>
              <p v-else-if="riga.esito.reachable" class="mt-2 text-sm text-[var(--avviso)]">
                ▲ {{ t('diagnostics.notBlossom') }}
              </p>
              <p v-else class="mt-2 text-sm text-[var(--pericolo)]">
                ✗ {{ t('diagnostics.unreachable', { error: riga.esito.error ?? '' }) }}
              </p>

              <p v-if="riga.esito.uploadHint" class="mt-1 text-xs text-[var(--testo-tenue)]">
                HEAD /upload → {{ riga.esito.uploadStatus ?? '?' }}: {{ riga.esito.uploadHint }}
              </p>
            </template>

            <p v-else-if="riga.errore" class="mt-2 text-sm text-[var(--pericolo)]">
              ✗ {{ riga.errore }}
            </p>
          </li>
        </ul>
      </BaseCard>
    </template>
  </div>
</template>
