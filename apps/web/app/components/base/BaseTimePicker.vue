<script setup lang="ts">
/**
 * A time, chosen on a round clock: the hour first, on two rings (1–12 outside,
 * 13–23 and 00 inside), then the minutes in steps of five. The same with a
 * mouse and with a finger, in every form of the app.
 *
 * The value is `HH:MM`, like the native time input's.
 */
defineProps<{ id?: string; describedBy?: string }>()
const model = defineModel<string>({ required: true })
const { t } = useI18n()

const open = ref(false)
const mode = ref<'h' | 'm'>('h')
const hour = ref(0)
const minute = ref(0)
const pad = (n: number): string => String(n).padStart(2, '0')

function show(): void {
  const [h, m] = (model.value || '00:00').split(':').map(Number)
  hour.value = h ?? 0
  minute.value = m ?? 0
  mode.value = 'h'
  open.value = true
}
function pick(v: number): void {
  if (mode.value === 'h') {
    hour.value = v
    mode.value = 'm'
  } else minute.value = v
}
function confirm(): void {
  model.value = `${pad(hour.value)}:${pad(minute.value)}`
  open.value = false
}

const C = 130
const at = (deg: number, r: number): [number, number] => [
  C + r * Math.sin((deg * Math.PI) / 180),
  C - r * Math.cos((deg * Math.PI) / 180),
]
const numbers = computed(() =>
  mode.value === 'h'
    ? [...Array(24)].map((_, h) => {
        const inner = h === 0 || h > 12
        const [x, y] = at((h % 12) * 30, inner ? 68 : 104)
        return { v: h, x, y, inner }
      })
    : [...Array(12)].map((_, i) => {
        const [x, y] = at(i * 30, 104)
        return { v: i * 5, x, y, inner: false }
      }),
)
const current = computed(() => {
  const v = mode.value === 'h' ? hour.value : minute.value
  return numbers.value.find((n) => n.v === v) ?? numbers.value[0]!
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
    <AppIcon name="clock" :size="18" />
    <span>{{ model || '—' }}</span>
  </button>

  <BaseDialog :open="open" :label="t('picker.chooseTime')" @close="open = false">
    <div class="head">
      <button
        type="button"
        :class="{ on: mode === 'h' }"
        :aria-label="t('picker.hours')"
        @click="mode = 'h'"
      >
        {{ pad(hour) }}
      </button>
      <span aria-hidden="true">:</span>
      <button
        type="button"
        :class="{ on: mode === 'm' }"
        :aria-label="t('picker.minutes')"
        @click="mode = 'm'"
      >
        {{ pad(minute) }}
      </button>
    </div>
    <p class="text-center text-sm text-[var(--testo-tenue)]">
      {{ mode === 'h' ? t('picker.pickHour') : t('picker.pickMinutes') }}
    </p>
    <div class="dial">
      <svg class="hand" width="260" height="260" aria-hidden="true">
        <line
          :x1="C"
          :y1="C"
          :x2="current.x"
          :y2="current.y"
          stroke="var(--accento)"
          stroke-width="2"
        />
        <circle :cx="C" :cy="C" r="4" fill="var(--accento)" />
        <circle :cx="current.x" :cy="current.y" r="20" fill="var(--accento)" />
      </svg>
      <button
        v-for="n in numbers"
        :key="`${mode}${n.v}`"
        type="button"
        class="dn"
        :class="{ in: n.inner, on: n.v === current.v }"
        :style="{ left: `${n.x}px`, top: `${n.y}px` }"
        :aria-label="pad(n.v)"
        @click="pick(n.v)"
      >
        {{ pad(n.v) }}
      </button>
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
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
  font: 600 44px var(--font-display);
}
.head button {
  font: inherit;
  color: var(--testo-tenue);
  background: var(--sfondo-alt);
  border: 0;
  border-radius: 14px;
  padding: 2px 12px;
  cursor: pointer;
}
.head button.on {
  background: var(--accento-tenue);
  color: var(--testo);
}
.dial {
  position: relative;
  width: 260px;
  height: 260px;
  margin: 0 auto;
  border-radius: 50%;
  background: var(--sfondo-alt);
}
.hand {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.dn {
  position: absolute;
  width: 40px;
  height: 40px;
  margin: -20px 0 0 -20px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--testo);
  font: 500 15px var(--font-sans);
  cursor: pointer;
  z-index: 1;
}
.dn.in {
  width: 34px;
  height: 34px;
  margin: -17px 0 0 -17px;
  font-size: 13px;
  color: var(--testo-tenue);
}
.dn:hover {
  background: var(--accento-tenue);
}
.dn.on {
  color: var(--accento-testo);
  font-weight: 700;
  background: transparent;
}
</style>
