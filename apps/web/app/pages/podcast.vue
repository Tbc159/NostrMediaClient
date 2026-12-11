<script setup lang="ts">
/**
 * The Podcast section: one heading and its tabs, the tab's page below.
 * Show, episodes, feed, distribution and import used to be scattered between
 * the profile and the media pages; here they sit together.
 */
const { t } = useI18n()
const route = useRoute()
const tabs = computed(() => [
  { to: '/podcast/show', label: t('podcast.tabs.show') },
  { to: '/podcast/episodes', label: t('podcast.tabs.episodes') },
  { to: '/podcast/feed', label: t('podcast.tabs.feed') },
  { to: '/podcast/distribution', label: t('podcast.tabs.distribution') },
  { to: '/podcast/import', label: t('podcast.tabs.import') },
])
const active = (to: string): boolean => route.path === to || route.path.startsWith(`${to}/`)
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-col gap-4">
      <h1 class="text-3xl font-bold tracking-tight">{{ t('nav.podcast') }}</h1>
      <nav class="tabs" :aria-label="t('nav.podcast')">
        <NuxtLink
          v-for="tab in tabs"
          :key="tab.to"
          :to="tab.to"
          :class="{ on: active(tab.to) }"
          :aria-current="active(tab.to) ? 'page' : undefined"
        >
          {{ tab.label }}
        </NuxtLink>
      </nav>
    </div>
    <NuxtPage />
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  border-bottom: 1px solid var(--bordo);
}
.tabs a {
  padding: 10px 16px;
  border-bottom: 3px solid transparent;
  margin-bottom: -1px;
  color: var(--testo-tenue);
  font-weight: 600;
  text-decoration: none;
}
.tabs a.on {
  border-color: var(--accento);
  color: var(--testo);
}
.tabs a:hover:not(.on) {
  color: var(--testo);
}
</style>
