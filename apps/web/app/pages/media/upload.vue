<script setup lang="ts">
const { t } = useI18n()
useHead({ title: () => `${t('media.upload')} · ${t('brand')}` })
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex justify-end">
      <BackButton fallback="/media" />
    </div>
    <MediaCaricaMedia modalita="generico" />
  </div>
</template>
