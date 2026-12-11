<script setup lang="ts">
/** Podcast → Feed: the RSS feed, published by this client on nsite. */
useHead({ title: 'Podcast · NostrPad' })
</script>

<template>
  <ClientOnly>
    <MediaFeedNsite />
  </ClientOnly>
</template>
