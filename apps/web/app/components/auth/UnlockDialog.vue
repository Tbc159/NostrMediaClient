<script setup lang="ts">
/**
 * The password of a local key, asked on the spot: when a signature needs it,
 * or from the header's «locked» badge. The page behind stays as it is, with
 * everything written so far.
 */
const { t } = useI18n()
const identita = useIdentity()
const { open, ask, finish } = useUnlock()

const password = ref('')
const error = ref<string | null>(null)

// The signature asks through the store: here is the dialog it waits on.
onMounted(() => identita.impostaRichiestaSblocco(ask))
onBeforeUnmount(() => identita.impostaRichiestaSblocco(null))

function unlock(): void {
  error.value = null
  try {
    identita.sblocca(password.value)
    password.value = ''
    finish(true)
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
}
function cancel(): void {
  password.value = ''
  error.value = null
  finish(false)
}
</script>

<template>
  <BaseDialog :open="open" :label="t('unlock.title')" @close="cancel">
    <form class="flex flex-col gap-4" @submit.prevent="unlock">
      <div class="flex items-center gap-3">
        <AppIcon name="lock" class="text-[var(--link)]" />
        <h2 class="text-xl font-semibold">{{ t('unlock.title') }}</h2>
      </div>
      <p class="text-[var(--testo-tenue)]">{{ t('unlock.explain') }}</p>
      <BaseField v-slot="{ id, describedBy }" :label="t('settings.identity.keyPassword')">
        <BaseInput
          :id="id"
          v-model="password"
          type="password"
          autocomplete="current-password"
          autofocus
          :described-by="describedBy"
        />
      </BaseField>
      <BaseAlert v-if="error" tono="pericolo">{{ error }}</BaseAlert>
      <div class="flex justify-end gap-2">
        <BaseButton @click="cancel">{{ t('picker.cancel') }}</BaseButton>
        <BaseButton type="submit" variant="primario" :disabled="!password">
          {{ t('settings.identity.unlock') }}
        </BaseButton>
      </div>
    </form>
  </BaseDialog>
</template>
