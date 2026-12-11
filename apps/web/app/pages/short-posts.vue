<script setup lang="ts">
import { getKindDefinition, normalizeHashtag } from '@nmc/nostr-core'

const { t, locale } = useI18n()
useHead({ title: () => `${t('nav.shortPosts')} · ${t('brand')}` })

const identita = useIdentity()
const bozza = useEventDraft()
const { drafts, save, remove } = useNoteDrafts()
const latest = useEventiPropri([1], { limite: 5 })
onMounted(() => {
  if (identita.pubkey) void latest.carica()
})
watch(
  () => identita.pubkey,
  (pk) => {
    if (pk) void latest.carica()
  },
)

const contenuto = ref('')
const hashtag = ref('')
const rispostaA = ref('')
const citazione = ref('')
const mostraAvanzate = ref(false)
/** The draft on screen, if the text came from one: publishing it removes it. */
const editing = ref<string | null>(null)
const composer = ref<HTMLElement | null>(null)

/** A conventional limit: no NIP imposes one, but relays have ceilings on messages. */
const LIMITE_CONSIGLIATO = 2000
const lunghezza = computed(() => contenuto.value.length)
const oltreLimite = computed(() => lunghezza.value > LIMITE_CONSIGLIATO)

// The lower-case convention applies here, to what the user writes: the kind
// writes the `t` tags as it receives them, because it can receive them from
// another client's event where rewriting them would do damage.
const hashtagList = computed(() =>
  hashtag.value
    .split(/[,\s]+/)
    .map((h) => normalizeHashtag(h))
    .filter(Boolean),
)

const puoComporre = computed(() => contenuto.value.trim().length > 0)

function componi(): void {
  const definizione = getKindDefinition(1)
  if (!definizione) {
    bozza.errore.value = t('shortPosts.noKind')
    return
  }
  bozza.costruisci(definizione, {
    content: contenuto.value.trim(),
    ...(hashtagList.value.length ? { hashtags: hashtagList.value } : {}),
    ...(rispostaA.value.trim()
      ? { replyTo: { id: rispostaA.value.trim(), pubkey: identita.pubkey ?? '' } }
      : {}),
    ...(citazione.value.trim() ? { quoteId: citazione.value.trim() } : {}),
  })
}

function nuovo(): void {
  contenuto.value = ''
  hashtag.value = ''
  rispostaA.value = ''
  citazione.value = ''
  editing.value = null
  bozza.azzera()
}

function saveDraft(): void {
  if (!contenuto.value.trim()) return
  editing.value = save(contenuto.value, hashtag.value, editing.value ?? undefined)
}

function edit(id: string): void {
  const d = drafts.value.find((x) => x.id === id)
  if (!d) return
  bozza.azzera()
  contenuto.value = d.content
  hashtag.value = d.hashtags
  editing.value = d.id
  composer.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// Once published, the draft it came from is no longer needed.
watch(
  () => bozza.pubblicato.value,
  (ok) => {
    if (ok && editing.value) {
      remove(editing.value)
      editing.value = null
    }
    if (ok) void latest.carica()
  },
)

const when = (ms: number): string =>
  new Date(ms).toLocaleString(locale.value === 'it' ? 'it-IT' : 'en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <h1 class="text-3xl font-bold tracking-tight">{{ t('nav.shortPosts') }}</h1>
      <p class="mt-1 text-[var(--testo-tenue)]">{{ t('shortPosts.lead') }}</p>
    </div>

    <ClientOnly>
      <BaseAlert v-if="identita.motivoNonFirmabile" tono="avviso">
        {{ identita.motivoNonFirmabile }}
        <NuxtLink to="/settings" class="underline">{{ t('common.goToSettings') }}</NuxtLink>
        · {{ t('shortPosts.canStillCompose') }}
      </BaseAlert>
    </ClientOnly>

    <div class="split">
      <div ref="composer" class="flex min-w-0 flex-col gap-6">
        <BaseCard>
          <form class="flex flex-col gap-4" @submit.prevent="componi">
            <BaseField v-slot="{ id, describedBy }" :label="t('shortPosts.content')" required>
              <BaseTextarea
                :id="id"
                v-model="contenuto"
                :rows="6"
                :placeholder="t('shortPosts.placeholder')"
                :described-by="describedBy"
              />
            </BaseField>

            <div class="flex items-center justify-between gap-2 text-xs">
              <span :class="oltreLimite ? 'text-[var(--avviso)]' : 'text-[var(--testo-tenue)]'">
                {{ t('shortPosts.chars', { n: lunghezza }) }}
                <template v-if="oltreLimite">
                  {{ t('shortPosts.tooLong', { n: LIMITE_CONSIGLIATO }) }}
                </template>
              </span>
              <button
                type="button"
                class="text-[var(--link)] underline"
                @click="mostraAvanzate = !mostraAvanzate"
              >
                {{ mostraAvanzate ? t('shortPosts.hideOptions') : t('shortPosts.moreOptions') }}
              </button>
            </div>

            <BaseField
              v-slot="{ id, describedBy }"
              label="Hashtag"
              :hint="t('shortPosts.hashtagHint')"
            >
              <BaseInput
                :id="id"
                v-model="hashtag"
                placeholder="nostr podcast"
                :described-by="describedBy"
              />
            </BaseField>

            <div v-if="mostraAvanzate" class="grid gap-4 sm:grid-cols-2">
              <BaseField
                v-slot="{ id, describedBy }"
                :label="t('shortPosts.replyTo')"
                :info="t('shortPosts.replyToInfo')"
              >
                <BaseInput
                  :id="id"
                  v-model="rispostaA"
                  :placeholder="t('shortPosts.eventId')"
                  :described-by="describedBy"
                />
              </BaseField>
              <BaseField
                v-slot="{ id, describedBy }"
                :label="t('shortPosts.quote')"
                :info="t('shortPosts.quoteInfo')"
              >
                <BaseInput
                  :id="id"
                  v-model="citazione"
                  :placeholder="t('shortPosts.eventId')"
                  :described-by="describedBy"
                />
              </BaseField>
            </div>

            <div class="flex flex-wrap gap-2">
              <BaseButton type="submit" variant="primario" :disabled="!puoComporre">
                {{ t('compose.compose') }}
              </BaseButton>
              <ClientOnly>
                <template v-if="bozza.template.value && !bozza.pubblicato.value">
                  <BaseButton
                    variant="primario"
                    :loading="bozza.inCorso.value || bozza.invio.inCorso.value"
                    :disabled="!identita.puoFirmare"
                    @click="bozza.firmaEPubblica()"
                  >
                    {{ bozza.firmato.value ? t('compose.publish') : t('compose.signAndPublish') }}
                  </BaseButton>
                  <BaseButton
                    v-if="!bozza.firmato.value"
                    variant="fantasma"
                    :loading="bozza.inCorso.value"
                    :disabled="!identita.puoFirmare"
                    @click="bozza.firma()"
                  >
                    {{ t('compose.signOnly') }}
                  </BaseButton>
                </template>
              </ClientOnly>
              <BaseButton :disabled="!puoComporre" @click="saveDraft">
                {{ t('shortPosts.saveDraft') }}
              </BaseButton>
              <BaseButton v-if="bozza.template.value" variant="fantasma" @click="nuovo">
                {{ t('compose.startOver') }}
              </BaseButton>
            </div>

            <ClientOnly>
              <p v-if="bozza.template.value" class="text-xs text-[var(--testo-tenue)]">
                {{ t('compose.destination') }}
                <template v-for="(r, i) in bozza.invio.destinazioni.value" :key="r">
                  <template v-if="i > 0">,</template>
                  <code>{{ r }}</code>
                </template>
                ·
                <NuxtLink to="/settings" class="underline">{{ t('nav.settings') }}</NuxtLink>
              </p>
            </ClientOnly>

            <PublishProgress :invio="bozza.invio" />
            <BaseAlert v-if="bozza.errore.value" tono="pericolo">
              {{ bozza.errore.value }}
            </BaseAlert>
          </form>
        </BaseCard>

        <BaseCard v-if="bozza.invio.esito.value" :title="t('compose.result')">
          <PublishResult :esito="bozza.invio.esito.value" />
        </BaseCard>

        <BaseCard v-if="bozza.template.value" :title="t('compose.event')">
          <EventPreview :template="bozza.template.value" :firmato="bozza.firmato.value" />
        </BaseCard>

        <BaseAlert tono="info">{{ t('shortPosts.notEditable') }}</BaseAlert>
      </div>

      <div class="flex min-w-0 flex-col gap-6">
        <ClientOnly>
          <BaseCard :title="t('shortPosts.drafts')">
            <p v-if="!drafts.length" class="text-sm text-[var(--testo-tenue)]">
              {{ t('shortPosts.noDrafts') }}
            </p>
            <ul v-else class="flex flex-col gap-2">
              <li v-for="d in drafts" :key="d.id" class="item adapt">
                <span class="bub"><AppIcon name="note" /></span>
                <div class="min-w-0 flex-1">
                  <p class="font-mono text-xs text-[var(--testo-tenue)]">
                    {{ t('shortPosts.draftKind') }}
                  </p>
                  <p class="line-clamp-3 font-semibold break-words">{{ d.content }}</p>
                </div>
                <div class="flex flex-col items-end gap-1.5">
                  <span class="text-xs text-[var(--testo-tenue)]">{{ when(d.savedAt) }}</span>
                  <BaseButton size="sm" :aria-label="t('shortPosts.edit')" @click="edit(d.id)">
                    <AppIcon name="edit" :size="16" />
                    <span class="adapt-label">{{ t('shortPosts.edit') }}</span>
                  </BaseButton>
                </div>
              </li>
            </ul>
          </BaseCard>

          <BaseCard :title="t('shortPosts.latest')">
            <p v-if="!latest.eventi.value.length" class="text-sm text-[var(--testo-tenue)]">
              {{ latest.caricamento.value ? t('allPosts.reading') : t('shortPosts.noLatest') }}
            </p>
            <div v-else class="flex flex-col gap-3">
              <EventKindRenderer v-for="e in latest.eventi.value" :key="e.id" :evento="e" />
            </div>
          </BaseCard>
        </ClientOnly>
      </div>
    </div>
  </div>
</template>

<style scoped>
.split {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
@media (max-width: 1100px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
}
.item {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 12px;
  border: 1px solid var(--bordo);
  border-radius: 16px;
}
.bub {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  background: var(--link-tenue);
  color: var(--link);
}
</style>
