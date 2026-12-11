<script setup lang="ts">
import { ICONS, type IconName } from '~/utils/icons'

/** One of NostrPad's line icons. Decorative: the text next to it, or an aria-label, says what it means. */
withDefaults(defineProps<{ name: IconName; size?: number }>(), { size: 20 })
</script>

<template>
  <!-- eslint-disable vue/no-v-html -- the paths are constants of this app (utils/icons.ts), never user input -->
  <svg
    class="flex-none"
    aria-hidden="true"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    v-html="ICONS[name]"
  />
</template>
