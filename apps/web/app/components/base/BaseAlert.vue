<script setup lang="ts">
withDefaults(defineProps<{ tono?: 'info' | 'successo' | 'avviso' | 'pericolo' }>(), {
  tono: 'info',
})

const toni = {
  info: 'border-[var(--bordo)] bg-[var(--sfondo-alt)] text-[var(--testo)]',
  successo: 'border-transparent bg-[var(--successo-tenue)] text-[var(--successo)]',
  avviso: 'border-transparent bg-[var(--avviso-tenue)] text-[var(--avviso)]',
  pericolo: 'border-transparent bg-[var(--pericolo-tenue)] text-[var(--pericolo)]',
}
</script>

<template>
  <!--
    role=alert for the tones that signal a problem alone: applying it to the
    informative notes too would make the screen reader needlessly noisy.
  -->
  <div
    :role="tono === 'pericolo' || tono === 'avviso' ? 'alert' : undefined"
    class="rounded-2xl border px-4 py-3 text-sm"
    :class="toni[tono]"
  >
    <slot />
  </div>
</template>
