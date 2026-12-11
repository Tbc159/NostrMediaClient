<script setup lang="ts">
import {
  encryptSecretKey,
  metadataDefinition,
  newSecretKey,
  passwordStrength,
  publicKeyFrom,
  toNpub,
  toNsec,
  wipeSecretKey,
  type SecretKey,
} from '@nmc/nostr-core'

import { useSincronizzazione } from '~/stores/sincronizzazione'

/**
 * The welcome guide, for whoever arrives with «Get started».
 *
 * 1. Your key: created here, from scratch. Whoever has a Nostr account
 *    already is sent to the sign-in dialog instead, and then on to step 2.
 * 2. Relays and Blossom: found on the key, or — for a new key — suggested,
 *    and published with the profile when the user goes on.
 * 3. External services: coming soon.
 * 4. Ready: where to start.
 */
definePageMeta({ layout: 'public' })
const { t } = useI18n()
useHead({ title: () => `${t('welcome.title')} · ${t('brand')}` })
const identita = useIdentity()
const signIn = useSignIn()
const sincronia = useSincronizzazione()
const invio = usePublish()

const step = ref(1)
const steps = computed(() => [
  t('welcome.steps.key'),
  t('welcome.steps.lists'),
  t('welcome.steps.services'),
  t('welcome.steps.ready'),
])

// ── 1 · the key ───────────────────────────────────────────────────────────
const name = ref('')
const password = ref('')
const repeat = ref('')
const error = ref<string | null>(null)
const strength = computed(() => passwordStrength(password.value))
const strengthColour = ['var(--pericolo)', 'var(--avviso)', 'var(--avviso)', 'var(--successo)']

/** The new secret lives here, outside reactive state, until it is handed to the identity store. */
let secret: SecretKey | null = null
const created = ref<{ npub: string; nsec: string; ncryptsec: string } | null>(null)
const nsecVisible = ref(true)
const saved = ref(false)
const copied = ref(false)
const isNewKey = ref(false)

function create(): void {
  error.value = null
  if (password.value !== repeat.value) return void (error.value = t('signIn.passwordsDiffer'))
  if (password.value.length < 8) return void (error.value = t('signIn.passwordTooShort'))
  secret = newSecretKey()
  created.value = {
    npub: toNpub(publicKeyFrom(secret)),
    nsec: toNsec(secret),
    ncryptsec: encryptSecretKey(secret, password.value),
  }
}

async function copyNsec(): Promise<void> {
  if (!created.value) return
  try {
    await navigator.clipboard.writeText(created.value.nsec)
    copied.value = true
  } catch {
    // Clipboard refused: the key stays selectable by hand.
  }
}

function downloadBackup(): void {
  if (!created.value) return
  const text = [
    t('welcome.backup.heading'),
    '',
    `npub: ${created.value.npub}`,
    `ncryptsec (NIP-49): ${created.value.ncryptsec}`,
    '',
    t('welcome.backup.howTo'),
    '',
  ].join('\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'nostrpad-key.txt'
  a.click()
  URL.revokeObjectURL(url)
}

function useNewKey(): void {
  if (!created.value || !secret) return
  try {
    identita.accediConChiave(created.value.nsec, password.value, name.value.trim() || undefined)
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
    return
  }
  wipeSecretKey(secret)
  secret = null
  password.value = ''
  repeat.value = ''
  created.value = null
  isNewKey.value = true
  step.value = 2
}

// Whoever signs in with a key they already have goes on to the lists.
watch(
  () => identita.autenticato,
  (dentro) => {
    if (dentro && step.value === 1 && !isNewKey.value) step.value = 2
  },
)
onBeforeUnmount(() => {
  if (secret) wipeSecretKey(secret)
})

// ── 2 · relays and Blossom ────────────────────────────────────────────────
const lists = computed(() => sincronia.locali?.liste ?? { relay: [], blossom: [] })
const publishing = ref(false)
const publishError = ref<string | null>(null)

/** For a new key: the profile (just the name, if given) and the two lists. */
async function publishNewKey(): Promise<void> {
  publishing.value = true
  publishError.value = null
  try {
    const display = name.value.trim()
    if (display && identita.pubkey) {
      const profile = await identita.firma(
        metadataDefinition.build(
          { name: display, display_name: display },
          { pubkey: identita.pubkey, now: Math.floor(Date.now() / 1000) },
        ),
      )
      if (!(await invio.pubblica(profile))) throw new Error(invio.errore.value ?? 'kind 0')
    }
    for (const which of ['relay', 'blossom'] as const) {
      if (!(await sincronia.pubblica(which))) {
        throw new Error(sincronia.errore[which] ?? which)
      }
    }
    step.value = 3
  } catch (e) {
    publishError.value = t('welcome.lists.publishFailed', {
      reason: e instanceof Error ? e.message : String(e),
    })
  } finally {
    publishing.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-[900px] flex-col gap-7">
    <div class="flex flex-col gap-2">
      <h1 class="text-3xl font-bold">{{ t('welcome.title') }}</h1>
      <p class="text-[var(--testo-tenue)]">{{ t('welcome.lead') }}</p>
    </div>

    <ol class="steps" :aria-label="t('welcome.title')">
      <li v-for="(s, i) in steps" :key="s" :class="{ on: i + 1 === step, done: i + 1 < step }">
        <span class="n">{{ i + 1 < step ? '✓' : i + 1 }}</span>
        {{ s }}
      </li>
    </ol>

    <ClientOnly>
      <!-- 1 · create the key -->
      <template v-if="step === 1">
        <BaseCard v-if="!created" :title="t('welcome.key.createTitle')">
          <form class="flex flex-col gap-4" @submit.prevent="create">
            <p>{{ t('welcome.key.explain') }}</p>
            <BaseField
              v-slot="{ id, describedBy }"
              :label="t('welcome.key.name')"
              :hint="t('welcome.key.nameHint')"
            >
              <BaseInput
                :id="id"
                v-model="name"
                :placeholder="t('welcome.key.namePlaceholder')"
                :described-by="describedBy"
              />
            </BaseField>
            <div class="grid gap-4 sm:grid-cols-2">
              <BaseField
                v-slot="{ id, describedBy }"
                :label="t('signIn.password')"
                :info="t('welcome.key.passwordInfo')"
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
              <BaseField v-slot="{ id, describedBy }" :label="t('signIn.repeat')" required>
                <BaseInput
                  :id="id"
                  v-model="repeat"
                  type="password"
                  autocomplete="new-password"
                  :described-by="describedBy"
                />
              </BaseField>
            </div>
            <div v-if="password" class="flex items-center gap-2 text-xs">
              <div class="h-1 w-24 overflow-hidden rounded-full bg-[var(--sfondo-alt)]">
                <div
                  class="h-full transition-all"
                  :style="{
                    width: `${((strength.score + 1) / 4) * 100}%`,
                    backgroundColor: strengthColour[strength.score],
                  }"
                />
              </div>
              <span :style="{ color: strengthColour[strength.score] }">{{ strength.label }}</span>
            </div>
            <BaseAlert v-if="error" tono="pericolo">{{ error }}</BaseAlert>
            <BaseButton type="submit" variant="primario" class="w-fit">
              {{ t('welcome.key.create') }}
            </BaseButton>
          </form>
        </BaseCard>

        <BaseCard v-else :title="t('welcome.key.safeTitle')">
          <div class="flex flex-col gap-4">
            <BaseAlert tono="pericolo">
              <strong>{{ t('welcome.key.onlyNow') }}</strong>
              {{ t('welcome.key.noRecovery') }}
            </BaseAlert>
            <code v-if="nsecVisible" class="text-sm break-all">{{ created.nsec }}</code>
            <p v-else class="text-sm text-[var(--testo-tenue)]">{{ t('welcome.key.hidden') }}</p>
            <div class="flex flex-wrap gap-2">
              <BaseButton v-if="nsecVisible" size="sm" @click="copyNsec">
                <AppIcon name="copy" :size="16" />
                {{ copied ? t('welcome.key.copied') : t('welcome.key.copy') }}
              </BaseButton>
              <BaseButton size="sm" @click="downloadBackup">
                {{ t('welcome.key.backup') }}
              </BaseButton>
              <BaseButton
                v-if="nsecVisible"
                size="sm"
                variant="fantasma"
                @click="nsecVisible = false"
              >
                {{ t('welcome.key.hide') }}
              </BaseButton>
            </div>
            <p class="text-sm">
              {{ t('welcome.key.publicKey') }}
              <code class="break-all">{{ created.npub }}</code>
            </p>
            <label class="flex items-center gap-2">
              <input v-model="saved" type="checkbox" class="size-5" />
              {{ t('welcome.key.saved') }}
            </label>
            <BaseAlert v-if="error" tono="pericolo">{{ error }}</BaseAlert>
            <BaseButton variant="primario" class="w-fit" :disabled="!saved" @click="useNewKey">
              {{ t('welcome.continue') }}
            </BaseButton>
          </div>
        </BaseCard>

        <p class="text-center text-sm text-[var(--testo-tenue)]">
          {{ t('welcome.key.haveAccount') }}
          <button type="button" class="text-[var(--link)] underline" @click="signIn.show()">
            {{ t('welcome.key.signInWithIt') }}
          </button>
          {{ t('welcome.key.signInWays') }}
        </p>
      </template>

      <!-- 2 · relays and Blossom -->
      <BaseCard v-else-if="step === 2" :title="t('welcome.lists.title')">
        <div class="flex flex-col gap-4">
          <BaseAlert v-if="isNewKey" tono="info">{{ t('welcome.lists.newKey') }}</BaseAlert>
          <BaseAlert v-else-if="sincronia.stato.relay === 'in-lettura'" tono="info">
            {{ t('welcome.lists.reading') }}
          </BaseAlert>
          <BaseAlert
            v-else-if="sincronia.pubblicate.relay || sincronia.pubblicate.blossom"
            tono="successo"
          >
            {{
              t('welcome.lists.found', {
                relays: sincronia.pubblicate.relay?.length ?? 0,
                servers: sincronia.pubblicate.blossom?.length ?? 0,
              })
            }}
          </BaseAlert>
          <BaseAlert v-else tono="info">{{ t('welcome.lists.none') }}</BaseAlert>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="flex flex-col gap-1">
              <strong>{{ t('welcome.lists.relays') }}</strong>
              <code v-for="r in lists.relay" :key="r.url" class="text-sm break-all">
                {{ r.url }}
              </code>
            </div>
            <div class="flex flex-col gap-1">
              <strong>{{ t('welcome.lists.blossom') }}</strong>
              <code v-for="b in lists.blossom" :key="b" class="text-sm break-all">{{ b }}</code>
            </div>
          </div>
          <p class="text-sm text-[var(--testo-tenue)]">{{ t('welcome.lists.changeLater') }}</p>
          <BaseAlert v-if="publishError" tono="pericolo">{{ publishError }}</BaseAlert>
          <div class="flex flex-wrap gap-2">
            <BaseButton
              v-if="isNewKey"
              variant="primario"
              :loading="publishing"
              @click="publishNewKey"
            >
              {{ t('welcome.lists.publishAndContinue') }}
            </BaseButton>
            <BaseButton v-else variant="primario" @click="step = 3">
              {{ t('welcome.continue') }}
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- 3 · external services: coming soon -->
      <BaseCard v-else-if="step === 3" :title="t('welcome.services.title')">
        <div class="flex flex-col gap-4">
          <p>{{ t('welcome.services.explain') }}</p>
          <ul class="flex list-disc flex-col gap-1.5 pl-5">
            <li>
              <strong>{{ t('welcome.services.processing') }}</strong>
              : {{ t('welcome.services.processingText') }}
            </li>
            <li>
              <strong>{{ t('welcome.services.import') }}</strong>
              : {{ t('welcome.services.importText') }}
            </li>
          </ul>
          <BaseAlert tono="avviso">
            <strong>{{ t('common.comingSoon') }}</strong>
            · {{ t('welcome.services.soon') }}
          </BaseAlert>
          <div class="flex flex-wrap justify-between gap-2">
            <BaseButton @click="step = 2">{{ t('common.back') }}</BaseButton>
            <BaseButton variant="primario" @click="step = 4">
              {{ t('welcome.continue') }}
            </BaseButton>
          </div>
        </div>
      </BaseCard>

      <!-- 4 · ready -->
      <BaseCard v-else :title="t('welcome.ready.title')">
        <div class="flex flex-col gap-4">
          <p>{{ t('welcome.ready.where') }}</p>
          <div class="grid gap-3 sm:grid-cols-2">
            <NuxtLink to="/short-posts" class="go">
              <AppIcon name="note" />
              {{ t('welcome.ready.write') }}
            </NuxtLink>
            <NuxtLink to="/podcast/show" class="go">
              <AppIcon name="mic" />
              {{ t('welcome.ready.podcast') }}
            </NuxtLink>
            <NuxtLink to="/podcast/import" class="go">
              <AppIcon name="wave" />
              {{ t('welcome.ready.import') }}
            </NuxtLink>
            <NuxtLink to="/all-posts" class="go">
              <AppIcon name="grid" />
              {{ t('welcome.ready.posts') }}
            </NuxtLink>
          </div>
          <div class="flex flex-wrap justify-between gap-2">
            <BaseButton @click="step = 3">{{ t('common.back') }}</BaseButton>
            <BaseButton to="/profile" variant="primario">{{ t('welcome.ready.done') }}</BaseButton>
          </div>
        </div>
      </BaseCard>
    </ClientOnly>
  </div>
</template>

<style scoped>
.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  padding: 0;
  margin: 0;
}
.steps li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px 6px 6px;
  border-radius: 999px;
  border: 1px solid var(--bordo);
  background: var(--superficie);
  color: var(--testo-tenue);
  font-size: 14px;
}
.steps .n {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--sfondo-alt);
  font-weight: 700;
}
.steps .on {
  border-color: var(--accento);
  color: var(--testo);
  font-weight: 600;
}
.steps .on .n,
.steps .done .n {
  background: var(--accento);
  color: var(--accento-testo);
}
.go {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1.5px solid var(--bordo);
  border-radius: 16px;
  color: var(--testo);
  font-weight: 600;
  text-decoration: none;
}
.go :deep(svg) {
  color: var(--link);
}
.go:hover {
  border-color: var(--accento);
}
</style>
