<script setup lang="ts">
/**
 * NostrPad's mark: three organic shapes in the app's colours — peach, teal,
 * sage — that overlap into one darker centre. `multiply` makes the overlap.
 */
withDefaults(defineProps<{ size?: number; label?: string }>(), { size: 30, label: undefined })
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="8 2 84 96"
    class="flex-none"
    style="isolation: isolate"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  >
    <path
      d="M18 40 C14 24 30 18 46 22 C60 25 66 36 62 54 C58 72 48 86 34 84 C20 82 22 60 18 40 Z"
      fill="var(--marchio-pesca)"
      fill-opacity=".92"
      style="mix-blend-mode: multiply"
    />
    <path
      d="M58 8 C72 4 86 12 84 30 C82 46 72 58 58 56 C46 54 44 40 48 26 C50 16 52 10 58 8 Z"
      fill="var(--marchio-teal)"
      fill-opacity=".92"
      style="mix-blend-mode: multiply"
    />
    <path
      d="M50 44 C62 40 70 50 68 66 C66 82 60 96 50 94 C40 92 38 78 40 62 C41 50 44 46 50 44 Z"
      fill="var(--marchio-salvia)"
      fill-opacity=".92"
      style="mix-blend-mode: multiply"
    />
  </svg>
</template>
