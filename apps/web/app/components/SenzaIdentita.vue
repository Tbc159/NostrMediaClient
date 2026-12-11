<script setup lang="ts">
/**
 * The fallback shown where an identity would be needed to have anything to
 * read: sign in, or start from the guide if there is no key yet.
 */
defineProps<{ cosa: string }>()
const { t } = useI18n()
const signIn = useSignIn()
</script>

<template>
  <BaseCard :title="t('gate.title')">
    <div class="flex flex-col gap-4">
      <p class="text-[var(--testo-tenue)]">{{ t('gate.text', { what: cosa }) }}</p>
      <div class="flex flex-wrap gap-2">
        <BaseButton variant="primario" @click="signIn.show()">{{ t('common.signIn') }}</BaseButton>
        <BaseButton to="/welcome">{{ t('gate.firstTime') }}</BaseButton>
      </div>
    </div>
  </BaseCard>
</template>
