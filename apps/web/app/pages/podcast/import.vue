<script setup lang="ts">
/** Podcast → Import: moving a podcast from another host. */
useHead({ title: 'Podcast · NostrPad' })
</script>

<template>
  <ClientOnly>
    <MediaImportaFeed />
  </ClientOnly>
</template>
