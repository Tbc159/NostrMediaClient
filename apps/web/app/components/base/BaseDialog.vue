<script setup lang="ts">
/**
 * A modal dialog on the browser's own <dialog>: focus stays inside, Escape
 * closes it, and the page behind is inert, with no library to do it.
 * A click on the backdrop closes it too.
 */
const props = defineProps<{ open: boolean; label: string }>()
const emit = defineEmits<{ close: [] }>()

const el = ref<HTMLDialogElement | null>(null)
watch(
  () => props.open,
  (o) => {
    if (!el.value) return
    if (o && !el.value.open) el.value.showModal()
    if (!o && el.value.open) el.value.close()
  },
)
onMounted(() => {
  if (props.open) el.value?.showModal()
})
function onClick(e: MouseEvent): void {
  if (e.target === el.value) emit('close')
}
</script>

<template>
  <dialog ref="el" class="dlg" :aria-label="label" @close="emit('close')" @click="onClick">
    <div class="dlg-body">
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.dlg {
  border: 0;
  padding: 0;
  border-radius: 22px;
  background: var(--superficie);
  color: var(--testo);
  max-width: min(620px, calc(100vw - 32px));
  max-height: 90vh;
}
.dlg::backdrop {
  background: rgb(20 24 22 / 45%);
}
.dlg-body {
  padding: 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
