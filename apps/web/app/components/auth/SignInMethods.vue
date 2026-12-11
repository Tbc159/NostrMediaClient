<script setup lang="ts">
import { passwordStrength } from '@nmc/nostr-core'

/**
 * The ways in with a key you already have: a browser extension (NIP-07), your
 * nsec protected by a password, or read-only with the public key. The remote
 * signer (NIP-46) is shown and marked «soon».
 *
 * Creating a new key is not here: it is the welcome guide's first step.
 */
const emit = defineEmits<{ done: [] }>()
const { t } = useI18n()
const identita = useIdentity()
onMounted(() => identita.rilevaEstensione())

type Method = 'extension' | 'nsec' | 'readonly'
const method = ref<Method>('extension')
const error = ref<string | null>(null)
const busy = ref(false)

const secret = ref('')
const password = ref('')
const repeat = ref('')
const npub = ref('')
const strength = computed(() => passwordStrength(password.value))
const strengthColour = ['var(--pericolo)', 'var(--avviso)', 'var(--avviso)', 'var(--successo)']

function choose(m: Method): void {
  method.value = m
  error.value = null
}

async function withExtension(): Promise<void> {
  error.value = null
  busy.value = true
  try {
    await identita.accediConEstensione()
    emit('done')
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    busy.value = false
  }
}

function withKey(): void {
  error.value = null
  if (password.value !== repeat.value) return void (error.value = t('signIn.passwordsDiffer'))
  if (password.value.length < 8) return void (error.value = t('signIn.passwordTooShort'))
  try {
    identita.accediConChiave(secret.value, password.value)
    // Sensitive material does not linger in memory or reappear on return.
    secret.value = ''
    password.value = ''
    repeat.value = ''
    emit('done')
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
}

function readOnly(): void {
  error.value = null
  try {
    identita.accediSolaLettura(npub.value)
    npub.value = ''
    emit('done')
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- Browser extension -->
    <div class="opt" :class="{ on: method === 'extension' }">
      <AppIcon name="out" class="text-[var(--link)]" />
      <div class="flex flex-1 flex-col gap-2">
        <button type="button" class="opt-head" @click="choose('extension')">
          <strong>{{ t('signIn.extension') }}</strong>
          <span class="text-sm text-[var(--testo-tenue)]">{{ t('signIn.extensionHint') }}</span>
        </button>
        <template v-if="method === 'extension'">
          <BaseAlert v-if="!identita.estensioneDisponibile" tono="avviso">
            {{ t('signIn.noExtension') }}
          </BaseAlert>
          <BaseButton
            variant="primario"
            size="sm"
            class="w-fit"
            :loading="busy"
            :disabled="!identita.estensioneDisponibile"
            @click="withExtension"
          >
            {{ t('signIn.connectExtension') }}
          </BaseButton>
        </template>
      </div>
    </div>

    <!-- Remote signer: coming soon -->
    <div class="opt soonopt" aria-disabled="true">
      <AppIcon name="relay" class="text-[var(--link)]" />
      <div class="flex flex-1 flex-col gap-1">
        <strong>
          {{ t('signIn.remote') }}
          <BaseSoon />
        </strong>
        <span class="text-sm text-[var(--testo-tenue)]">{{ t('signIn.remoteHint') }}</span>
      </div>
    </div>

    <!-- Your nsec, encrypted with a password -->
    <div class="opt" :class="{ on: method === 'nsec' }">
      <AppIcon name="key" class="text-[var(--link)]" />
      <div class="flex flex-1 flex-col gap-3">
        <button type="button" class="opt-head" @click="choose('nsec')">
          <strong>{{ t('signIn.nsec') }}</strong>
          <span class="text-sm text-[var(--testo-tenue)]">{{ t('signIn.nsecHint') }}</span>
        </button>
        <form v-if="method === 'nsec'" class="flex flex-col gap-3" @submit.prevent="withKey">
          <BaseField
            v-slot="{ id, describedBy }"
            :label="t('signIn.privateKey')"
            :hint="t('signIn.privateKeyHint')"
            required
          >
            <BaseInput
              :id="id"
              v-model="secret"
              type="password"
              autocomplete="off"
              placeholder="nsec1…"
              :described-by="describedBy"
            />
          </BaseField>
          <div class="grid gap-3 sm:grid-cols-2">
            <BaseField
              v-slot="{ id, describedBy }"
              :label="t('signIn.password')"
              :info="t('signIn.passwordInfo')"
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
          <BaseButton type="submit" variant="primario" size="sm" class="w-fit">
            {{ t('signIn.useKey') }}
          </BaseButton>
        </form>
      </div>
    </div>

    <!-- Read-only -->
    <div class="opt" :class="{ on: method === 'readonly' }">
      <AppIcon name="user" class="text-[var(--link)]" />
      <div class="flex flex-1 flex-col gap-3">
        <button type="button" class="opt-head" @click="choose('readonly')">
          <strong>{{ t('signIn.readOnly') }}</strong>
          <span class="text-sm text-[var(--testo-tenue)]">{{ t('signIn.readOnlyHint') }}</span>
        </button>
        <form v-if="method === 'readonly'" class="flex flex-col gap-3" @submit.prevent="readOnly">
          <BaseField
            v-slot="{ id, describedBy }"
            :label="t('signIn.publicKey')"
            :hint="t('signIn.publicKeyHint')"
            required
          >
            <BaseInput :id="id" v-model="npub" placeholder="npub1…" :described-by="describedBy" />
          </BaseField>
          <BaseButton type="submit" variant="primario" size="sm" class="w-fit">
            {{ t('signIn.enterReadOnly') }}
          </BaseButton>
        </form>
      </div>
    </div>

    <BaseAlert v-if="error" tono="pericolo">{{ error }}</BaseAlert>
  </div>
</template>

<style scoped>
.opt {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 14px 16px;
  border: 1.5px solid var(--bordo);
  border-radius: 16px;
  background: var(--superficie);
}
.opt.on {
  border-color: var(--accento);
  background: var(--accento-tenue);
}
.opt-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
  background: none;
  border: 0;
  padding: 0;
  color: var(--testo);
  cursor: pointer;
}
.soonopt {
  opacity: 0.6;
}
</style>
