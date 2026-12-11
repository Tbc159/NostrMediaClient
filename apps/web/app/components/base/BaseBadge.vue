<script setup lang="ts">
defineProps<{ tono?: 'neutro' | 'accento' | 'successo' | 'avviso' }>()

const toni = {
  neutro: 'bg-[var(--sfondo-alt)] text-[var(--testo-tenue)]',
  accento: 'bg-[var(--accento)] text-[var(--accento-testo)]',
  successo: 'bg-[var(--successo-tenue)] text-[var(--successo)]',
  avviso: 'bg-[var(--avviso-tenue)] text-[var(--avviso)]',
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold"
    :class="toni[tono ?? 'neutro']"
  >
    <slot />
  </span>
</template>
