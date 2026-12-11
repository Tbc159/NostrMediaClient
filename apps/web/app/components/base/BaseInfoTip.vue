<script setup lang="ts">
/**
 * An «i» that explains: the text shows on hover with a mouse, and on a tap
 * on touch screens (a second tap, a tap elsewhere or Escape close it).
 * It keeps a form's fields symmetric when one of them needs a longer note.
 */
defineProps<{ text: string }>()
const { t } = useI18n()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const tipId = useId()

function onDocument(e: Event): void {
  if (root.value && !root.value.contains(e.target as Node)) open.value = false
}
function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') open.value = false
}
onMounted(() => {
  document.addEventListener('pointerdown', onDocument)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocument)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <span ref="root" class="tip" :class="{ open }">
    <button
      type="button"
      class="tipb"
      :aria-label="t('common.moreInfo')"
      :aria-expanded="open"
      :aria-describedby="tipId"
      @click="open = !open"
    >
      i
    </button>
    <span :id="tipId" role="tooltip" class="tipt">{{ text }}</span>
  </span>
</template>

<style scoped>
.tip {
  position: relative;
  display: inline-flex;
}
.tipb {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1.5px solid var(--link);
  background: transparent;
  color: var(--link);
  font: italic 700 12px/1 var(--font-sans);
  cursor: pointer;
}
.tipt {
  display: none;
  position: absolute;
  left: 50%;
  bottom: calc(100% + 8px);
  transform: translateX(-50%);
  width: max-content;
  max-width: min(260px, 70vw);
  padding: 8px 12px;
  border-radius: 12px;
  background: var(--testo);
  color: var(--superficie);
  font: 400 13px/1.4 var(--font-sans);
  z-index: 30;
  box-shadow: var(--ombra);
}
.open .tipt {
  display: block;
}
@media (hover: hover) {
  .tip:hover .tipt,
  .tipb:focus-visible + .tipt {
    display: block;
  }
}
</style>
