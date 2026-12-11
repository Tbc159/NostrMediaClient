<script setup lang="ts">
/** What an old address shows for the instant before the redirect, or without JavaScript. */
defineProps<{ to: string }>()
const { t } = useI18n()
</script>

<template>
  <p class="text-sm text-[var(--testo-tenue)]">
    {{ t('moved.notice') }}
    <NuxtLink :to="to" class="underline">{{ to }}</NuxtLink>
  </p>
</template>
