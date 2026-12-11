<script setup lang="ts">
/** Podcast → Episodes → New episode: the uploader in its episode guise. */
useHead({ title: 'Podcast · NostrPad' })
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex justify-end">
      <BackButton fallback="/podcast/episodes" />
    </div>
    <MediaCaricaMedia modalita="podcast" />
  </div>
</template>
