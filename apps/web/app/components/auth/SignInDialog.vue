<script setup lang="ts">
/**
 * «Sign in», from anywhere: the header's button, the public home, a page that
 * needs an identity. For whoever has no key yet there is a way to the guide.
 */
const { t } = useI18n()
const { open, close, done } = useSignIn()
</script>

<template>
  <BaseDialog :open="open" :label="t('signIn.title')" @close="close">
    <div class="flex items-center justify-between gap-3">
      <h2 class="text-xl font-semibold">{{ t('signIn.title') }}</h2>
      <BaseButton size="sm" variant="fantasma" :aria-label="t('picker.cancel')" @click="close">
        ×
      </BaseButton>
    </div>
    <AuthSignInMethods @done="done" />
    <p class="text-sm text-[var(--testo-tenue)]">
      {{ t('signIn.noKey') }}
      <NuxtLink to="/welcome" class="text-[var(--link)] underline" @click="close">
        {{ t('signIn.createOne') }}
      </NuxtLink>
    </p>
  </BaseDialog>
</template>
