<script setup lang="ts">
/** What an old address shows for the instant before the redirect, or without JavaScript. */
defineProps<{ to: string }>()
</script>

<template>
  <p class="text-sm text-[var(--testo-tenue)]">
    This page has moved:
    <NuxtLink :to="to" class="underline">{{ to }}</NuxtLink>
  </p>
</template>
