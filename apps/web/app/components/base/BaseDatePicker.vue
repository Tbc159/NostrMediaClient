<script setup lang="ts">
/**
 * A date, chosen on a month calendar. The same on every device and in every
 * form of the app: the browser's own date input looks different everywhere,
 * and on desktop it is a row of spinners.
 *
 * The value is an ISO date, `YYYY-MM-DD`, like the native input's.
 */
defineProps<{ id?: string; describedBy?: string }>()
const model = defineModel<string>({ required: true })
const { t, locale } = useI18n()

const tag = computed(() => (locale.value === 'it' ? 'it-IT' : 'en-GB'))
const asDate = (iso: string): Date => new Date(`${iso}T12:00:00`)
const fmt = (iso: string, o: Intl.DateTimeFormatOptions): string =>
  iso ? asDate(iso).toLocaleDateString(tag.value, o) : ''
const pad = (n: number): string => String(n).padStart(2, '0')
const isoOf = (y: number, m: number, d: number): string => `${y}-${pad(m + 1)}-${pad(d)}`
const today = (): string => {
  const d = new Date()
  return isoOf(d.getFullYear(), d.getMonth(), d.getDate())
}

const open = ref(false)
const selected = ref('')
const year = ref(0)
const month = ref(0)

function show(): void {
  selected.value = model.value || today()
  const d = asDate(selected.value)
  year.value = d.getFullYear()
  month.value = d.getMonth()
  open.value = true
}
function move(step: number): void {
  const d = new Date(year.value, month.value + step, 1)
  year.value = d.getFullYear()
  month.value = d.getMonth()
}
function confirm(): void {
  model.value = selected.value
  open.value = false
}

const monthLabel = computed(() =>
  new Date(year.value, month.value, 1).toLocaleDateString(tag.value, {
    month: 'long',
    year: 'numeric',
  }),
)
// Weekday initials from Monday: 30 November 2026 is a Monday.
const weekdays = computed(() =>
  [...Array(7)].map((_, i) =>
    new Date(2026, 10, 30 + i).toLocaleDateString(tag.value, { weekday: 'narrow' }),
  ),
)
const cells = computed(() => {
  const lead = (new Date(year.value, month.value, 1).getDay() + 6) % 7
  const days = new Date(year.value, month.value + 1, 0).getDate()
  return [
    ...Array<null>(lead).fill(null),
    ...[...Array(days)].map((_, i) => isoOf(year.value, month.value, i + 1)),
  ]
})
</script>

<template>
  <button
    :id="id"
    type="button"
    class="picker superficie"
    aria-haspopup="dialog"
    :aria-describedby="describedBy"
    @click="show"
  >
    <AppIcon name="cal" :size="18" />
    <span>{{ fmt(model, { day: 'numeric', month: 'short', year: 'numeric' }) || '—' }}</span>
  </button>

  <BaseDialog :open="open" :label="t('picker.chooseDate')" @close="open = false">
    <p class="head">
      <span>{{ fmt(selected, { weekday: 'short', day: 'numeric', month: 'short' }) }}</span>
    </p>
    <div class="flex items-center justify-between gap-2">
      <BaseButton size="sm" :aria-label="t('picker.prevMonth')" @click="move(-1)">‹</BaseButton>
      <strong class="capitalize">{{ monthLabel }}</strong>
      <BaseButton size="sm" :aria-label="t('picker.nextMonth')" @click="move(1)">›</BaseButton>
    </div>
    <div class="grid7">
      <span v-for="(w, i) in weekdays" :key="`w${i}`" class="wd" aria-hidden="true">{{ w }}</span>
      <template v-for="(c, i) in cells" :key="i">
        <span v-if="!c" />
        <button
          v-else
          type="button"
          class="day"
          :class="{ on: c === selected, today: c === today() }"
          :aria-pressed="c === selected"
          :aria-label="fmt(c, { day: 'numeric', month: 'long', year: 'numeric' })"
          @click="selected = c"
        >
          {{ Number(c.slice(8)) }}
        </button>
      </template>
    </div>
    <div class="flex justify-end gap-2">
      <BaseButton @click="open = false">{{ t('picker.cancel') }}</BaseButton>
      <BaseButton variant="primario" @click="confirm">OK</BaseButton>
    </div>
  </BaseDialog>
</template>

<style scoped>
.picker {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  border-width: 1px;
  border-radius: 12px;
  color: var(--testo);
  font: inherit;
  font-size: 16px;
  text-align: left;
  cursor: pointer;
}
.picker :deep(svg) {
  color: var(--testo-tenue);
}
.picker:hover {
  border-color: var(--accento-forte);
}
.head {
  text-align: center;
}
.head span {
  display: inline-block;
  padding: 2px 12px;
  border-radius: 14px;
  background: var(--accento-tenue);
  font: 600 30px var(--font-display);
}
.grid7 {
  display: grid;
  grid-template-columns: repeat(7, 40px);
  gap: 2px;
  justify-content: center;
}
.wd {
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: var(--testo-tenue);
  padding: 4px 0;
}
.day {
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--testo);
  font: 500 15px var(--font-sans);
  cursor: pointer;
}
.day:hover {
  background: var(--accento-tenue);
}
.day.today {
  box-shadow: inset 0 0 0 1.5px var(--accento-forte);
}
.day.on {
  background: var(--accento);
  color: var(--accento-testo);
  font-weight: 700;
}
</style>
