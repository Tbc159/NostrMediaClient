<script setup lang="ts">
/**
 * «← Back», to the screen you came from: the browser's history when there is
 * one inside the app, else a sensible page of the section.
 */
const props = defineProps<{ fallback: string }>()
const { t } = useI18n()
const router = useRouter()
function back(): void {
  if (import.meta.client && window.history.state?.back) router.back()
  else void navigateTo(props.fallback)
}
</script>

<template>
  <BaseButton variant="fantasma" @click="back">← {{ t('common.back') }}</BaseButton>
</template>
