<script setup lang="ts">
/** The «soon» label: a feature that is shown but cannot be used yet. */
const { t } = useI18n()
</script>

<template>
  <span
    class="ml-1 inline-flex rounded-full bg-[var(--avviso-tenue)] px-2 py-px text-[11px] font-semibold text-[var(--avviso)]"
  >
    {{ t('common.soon') }}
  </span>
</template>
