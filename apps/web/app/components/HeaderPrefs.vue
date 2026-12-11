<script setup lang="ts">
import { LOCALES } from '~/utils/i18n'

/** Language and theme, in every header: public pages included. */
const { t, locale, setLocale } = useI18n()
const { setTheme, effective } = useTheme()
</script>

<template>
  <div class="seg" role="group" :aria-label="t('header.language')">
    <button
      v-for="l in LOCALES"
      :key="l"
      type="button"
      :class="{ on: locale === l }"
      :aria-pressed="locale === l"
      @click="setLocale(l)"
    >
      {{ l.toUpperCase() }}
    </button>
  </div>
  <ClientOnly>
    <button
      type="button"
      class="iconbtn"
      :aria-label="t('header.switchTheme')"
      :title="t('header.switchTheme')"
      @click="setTheme(effective() === 'dark' ? 'light' : 'dark')"
    >
      <AppIcon :name="effective() === 'dark' ? 'sun' : 'moon'" :size="18" />
    </button>
  </ClientOnly>
</template>

<style scoped>
.seg {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid var(--bordo);
  background: var(--superficie);
}
.seg button {
  min-height: 36px;
  min-width: 40px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--testo-tenue);
  font: 600 13px var(--font-sans);
  cursor: pointer;
}
.seg button.on {
  background: var(--accento);
  color: var(--accento-testo);
}
.iconbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  border-radius: 999px;
  border: 1px solid var(--bordo);
  background: var(--superficie);
  color: var(--testo-tenue);
  cursor: pointer;
}
</style>
